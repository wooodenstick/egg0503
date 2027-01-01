export type Series = [string, number][];
export type Feed = { usd: Series; inr: Series; oil: Series; release: string };
export function selectFeed(prev: Feed, fresh: Partial<Feed>) {
  const fx = !!(
    fresh.inr &&
    fresh.usd &&
    fresh.inr.at(-1)![0] >= prev.inr.at(-1)![0]
  );
  const stocks = !!(
    fresh.oil &&
    fresh.release &&
    fresh.oil.at(-1)![0] >= prev.oil.at(-1)![0]
  );
  return {
    data: {
      inr: fx ? fresh.inr! : prev.inr,
      usd: fx ? fresh.usd! : prev.usd,
      oil: stocks ? fresh.oil! : prev.oil,
      release: stocks ? fresh.release! : prev.release,
    },
    fx,
    stocks,
  };
}
export function rupee(d: Feed): Series {
  const usd = new Map(d.usd);
  return d.inr
    .filter(([date]) => usd.has(date))
    .map(([date, v]) => [date, v / usd.get(date)!]);
}
export const change = (v: number, base: number) => 100 * (v / base - 1);
export function study(series: Series) {
  const last = series.at(-1)!,
    prev = series.at(-2)!;
  const moves = series.slice(1).map(([, v], i) => change(v, series[i][1]));
  function z(i: number) {
    const prior = moves.slice(i - 20, i),
      mean = prior.reduce((a, b) => a + b, 0) / 20;
    const sd = Math.sqrt(prior.reduce((a, b) => a + (b - mean) ** 2, 0) / 19);
    return sd ? (moves[i] - mean) / sd : null;
  }
  const score = z(moves.length - 1),
    move = moves.at(-1)!;
  const extreme = score != null && Math.abs(score) >= 2;
  const past = moves.flatMap((v, i) => {
    if (
      i < 20 ||
      i >= moves.length - 1 ||
      Math.sign(v) !== Math.sign(move) ||
      Math.abs(z(i) ?? 0) < 2
    )
      return [];
    return [{ date: series[i + 1][0], move: v, next: moves[i + 1] }];
  });
  return {
    last,
    prev,
    move,
    score,
    extreme,
    past,
    continued: past.filter((x) => Math.sign(x.next) === Math.sign(move)).length,
  };
}
export function response(series: Series, event: string) {
  const before = series.filter(([d]) => d < event).at(-1),
    after = series.find(([d]) => d > event);
  if (
    !before ||
    !after ||
    Date.parse(after[0]) - Date.parse(before[0]) > 7 * 86400000
  )
    return null;
  return { before, after, move: change(after[1], before[1]) };
}

export function readPrices(text: string, today: string) {
  const [head, ...lines] = text.trim().split(/\r?\n/);
  if (
    head.trim().toLowerCase() !== "date,open,close,volume" ||
    lines.length < 22 ||
    lines.length > 10000
  )
    throw Error();
  const close: Series = [],
    volume: Series = [];
  let open = 0;
  for (const line of lines) {
    const [date, a, b, c, ...extra] = line.trim().split(",");
    if (
      extra.length ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      date > today ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      date <= (close.at(-1)?.[0] ?? "") ||
      ![a, b, c].every(
        (n) =>
          /^\d+(\.\d+)?$/.test(n) &&
          Number(n) > 0 &&
          Number.isFinite(Number(n)),
      ) ||
      !Number.isSafeInteger(+c)
    )
      throw Error();
    close.push([date, +b]);
    volume.push([date, +c]);
    open = +a;
  }
  return { close, volume, gap: change(open, close.at(-2)![1]) };
}
