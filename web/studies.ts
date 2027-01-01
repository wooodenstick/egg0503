import type { Bar } from "./market";
export type Security = {
  symbol: string;
  sector: string;
  bars: Bar[];
  origin: string;
};
const delta = (x: number, y: number) => 100 * (x / y - 1);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export function median(values: number[]) {
  const xs = values.slice().sort((a, b) => a - b),
    k = xs.length >> 1;
  return xs.length % 2 ? xs[k] : (xs[k - 1] + xs[k]) / 2;
}
function smooth(xs: number[], n: number, w = 2 / (1 + n)) {
  if (xs.length < n) return [];
  const output = [mean(xs.slice(0, n))];
  for (const v of xs.slice(n)) output.push(output.at(-1)! * (1 - w) + w * v);
  return output;
}
function range(b: Bar[], i: number) {
  const prior = b.slice(i - 20, i),
    x = b[i];
  if (x.high == null)
    return { ceiling: null, floor: null, pattern: "Range unavailable" };
  const ceiling = Math.max(...prior.map((r) => r.high!)),
    floor = Math.min(...prior.map((r) => r.low!));
  return {
    ceiling,
    floor,
    pattern:
      x.close > ceiling
        ? "Breakout"
        : x.high > ceiling && x.close < ceiling
          ? "Failed breakout"
          : x.close < floor
            ? "Breakdown"
            : "Inside prior range",
  };
}
export function describe(b: Bar[]) {
  if (b.length < 22) throw Error();
  const last = b.at(-1)!,
    prices = b.map((x) => x.close),
    prev = b.at(-2)!;
  const diffs = prices.slice(1).map((v, i) => v - prices[i]);
  const gain = smooth(
      diffs.map((x) => Math.max(x, 0)),
      14,
      1 / 14,
    ).at(-1)!,
    loss = smooth(
      diffs.map((x) => Math.max(-x, 0)),
      14,
      1 / 14,
    ).at(-1)!;
  const fast = smooth(prices, 12),
    slow = smooth(prices, 26),
    macd = slow.map((x, i) => fast[i + 14] - x);
  const tr =
    last.high == null
      ? []
      : b
          .slice(1)
          .map(
            (v, i) =>
              Math.max(v.high!, prices[i]) - Math.min(v.low!, prices[i]),
          );
  const volume = median(b.slice(-21, -1).map((x) => x.volume));
  const ret = (n: number) =>
    prices.length > n ? delta(last.close, prices.at(-n - 1)!) : null;
  const avg = (n: number) =>
    prices.length >= n ? mean(prices.slice(-n)) : null;
  return {
    ...range(b, b.length - 1),
    date: last.date,
    price: last.close,
    day: ret(1)!,
    week: ret(5)!,
    month: ret(20)!,
    quarter: ret(60),
    gap: delta(last.open, prev.close),
    volume: last.volume / volume,
    turnover: median(b.slice(-20).map((x) => x.volume * x.close)),
    atr: smooth(tr, 14, 1 / 14).at(-1) ?? null,
    rangeRatio:
      tr.length && median(tr.slice(-21, -1)) > 0
        ? tr.at(-1)! / median(tr.slice(-21, -1))
        : null,
    ma20: avg(20)!,
    ma50: avg(50),
    ma200: avg(200),
    macd: macd.at(-1) ?? null,
    signal: smooth(macd, 9).at(-1) ?? null,
    rsi: gain + loss === 0 ? null : (100 * gain) / (gain + loss),
    drawdown:
      prices.length >= 252
        ? delta(last.close, Math.max(...prices.slice(-252)))
        : null,
    gaps: b
      .slice(1)
      .filter(
        (x, i) => Date.parse(x.date) - Date.parse(b[i].date) > 5 * 86400000,
      ).length,
  };
}
export function aligned(a: Bar[], b: Bar[], n = 20) {
  return (
    a.length > n &&
    b.length > n &&
    a.slice(-1 - n).every((x, i) => x.date === b[b.length - n - 1 + i].date)
  );
}
export function correlation(a: Bar[], b: Bar[]) {
  if (!aligned(a, b)) return null;
  function demean(x: Bar[]) {
    const z = x.slice(-21),
      rets = z.slice(1).map((v, i) => delta(v.close, z[i].close)),
      m = mean(rets);
    return rets.map((r) => r - m);
  }
  const dot = (x: number[], y: number[]) =>
    x.reduce((s, r, i) => s + r * y[i], 0);
  const x = demean(a),
    y = demean(b),
    d = Math.sqrt(dot(x, x) * dot(y, y));
  return d > 1e-12 ? dot(x, y) / d : null;
}
// Exclude any outcome crossing the chronological split. Signals use only bars through i.
export function compareWindows(b: Bar[], cost: number, rule: string) {
  if (!Number.isFinite(cost) || cost < 0 || cost >= 10000) throw Error();
  const split = Math.floor(b.length * 0.7);
  function evaluate(start: number, end: number, baseline: boolean) {
    let equity = 1,
      peak = 1,
      draw = 0;
    const results: number[] = [];
    for (let i = Math.max(20, start); i + 5 < end; i++) {
      const x = b[i],
        prior = b.slice(i - 20, i),
        pattern = range(b, i).pattern;
      const match =
        rule === "Momentum"
          ? x.close > b[i - 5].close && x.close > b[i - 20].close
          : rule === "Breakout"
            ? pattern === "Breakout" &&
              x.volume > median(prior.map((v) => v.volume))
            : pattern === "Failed breakout";
      if (!baseline && !match) continue;
      const net = delta(b[i + 5].close, b[i + 1].open) - cost / 100;
      results.push(net);
      equity *= 1 + net / 100;
      peak = Math.max(peak, equity);
      draw = Math.min(draw, delta(equity, peak));
      i += 4;
    }
    return {
      n: results.length,
      avg: results.length ? mean(results) : null,
      positive: results.filter((x) => x > 0).length,
      draw: results.length ? draw : null,
    };
  }
  return {
    split: b[split].date,
    early: evaluate(0, split, false),
    late: evaluate(split, b.length, false),
    baseline: evaluate(split, b.length, true),
  };
}
export function capacity(
  entry: number,
  floor: number,
  stress: number,
  fees: number,
  budget: number,
  spent: number,
  cash: number,
  aggregate: number,
  group: number,
  liquidity: number,
) {
  if (
    ![
      entry,
      floor,
      stress,
      fees,
      budget,
      spent,
      cash,
      aggregate,
      group,
      liquidity,
    ].every(
      (v) =>
        Number.isFinite(v) &&
        v >= 0 &&
        Number.isSafeInteger(Math.round(v * 100)),
    ) ||
    floor >= entry ||
    stress > floor ||
    !Number.isSafeInteger(liquidity)
  )
    throw Error();
  const p = (x: number) => Math.round(x * 100);
  const unit = p(entry) - p(stress) + p(fees);
  if (unit <= 0) throw Error();
  const caps = [
    ["Thesis", Math.floor(Math.max(0, p(budget) - p(spent)) / unit)],
    ["Portfolio", Math.floor(p(aggregate) / unit)],
    ["Group", Math.floor(p(group) / unit)],
    ["Cash", Math.floor(p(cash) / (p(entry) + p(fees)))],
    ["Liquidity", liquidity],
  ] as const;
  const units = Math.min(...caps.map((x) => x[1]));
  return {
    units,
    loss: (units * unit) / 100,
    binding: caps
      .filter((x) => x[1] === units)
      .map((x) => x[0])
      .join(", "),
  };
}
