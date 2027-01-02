import type { Bar } from "./market";
export type Instrument = { symbol: string; token: number };
export type Quote = {
  symbol: string;
  last: number;
  previous: number;
  stamp: string | null;
  volume: number | null;
};
export type Archive = {
  id: string;
  created: string;
  date: string;
  requested: number;
  usable: number;
  tested: number;
  cases: { symbol: string; method: string; start: string; price: number }[];
};
const pct = (a: number, b: number) => (a / b - 1) * 100;
export const india = (time = Date.now()) =>
  new Date(time + 19800000).toISOString().slice(0, 10);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
export function breadth(
  rows: Quote[],
  requested: number,
  today: string,
  limit = 24,
) {
  const dates = rows
    .map((q) => q.stamp?.slice(0, 10) ?? "")
    .filter(
      (d) =>
        /^\d{4}-\d\d-\d\d$/.test(d) &&
        d <= today &&
        today !== "" &&
        Date.parse(today) - Date.parse(d) <= 5 * 86400000,
    );
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(d, (counts.get(d) ?? 0) + 1);
  const date =
    [...counts].sort(
      (a, b) => b[1] - a[1] || b[0].localeCompare(a[0]),
    )[0]?.[0] ?? "";
  const list = rows
    .filter((q) => date && q.stamp?.slice(0, 10) === date)
    .map((q) => ({ ...q, move: pct(q.last, q.previous) }));
  const up = list.filter((x) => x.move > 0).length,
    down = list.filter((x) => x.move < 0).length;
  const sufficient = requested > 0 && list.length >= requested * 0.8;
  const regime = !sufficient
    ? "Coverage too low"
    : up >= list.length * 0.6
      ? "Broad advance"
      : down >= list.length * 0.6
        ? "Broad decline"
        : "Mixed participation";
  const available = list.filter((x) => Math.abs(x.move) < 25);
  const byMove = available.slice().sort((a, b) => b.move - a.move);
  const liquid = available
    .filter((x) => x.volume && x.volume * x.last >= 1e7)
    .sort((a, b) => b.volume! * b.last - a.volume! * a.last);
  const queues = [byMove, liquid, [...byMove].reverse()];
  const picks = new Set<string>();
  for (let i = 0; i < available.length && picks.size < limit; i++)
    for (const a of queues)
      if (a[i] && picks.size < limit) picks.add(a[i].symbol);
  return {
    date,
    list,
    up,
    down,
    sufficient,
    regime,
    picks: sufficient ? [...picks] : [],
  };
}
export function candles(
  rows: [string, number, number, number, number, number][],
  today: string,
  index = false,
  inclusive = false,
) {
  let prev = "";
  return rows.map((row) => {
    const [d, o, h, l, c, v] = row,
      date = String(d);
    if (
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      date <= prev ||
      date > today ||
      (!inclusive && date === today) ||
      ![o, h, l, c].every((x) => Number.isFinite(x) && x > 0) ||
      h < Math.max(o, c) ||
      l > Math.min(o, c) ||
      !Number.isSafeInteger(v) ||
      v < (index ? 0 : 1)
    )
      throw Error();
    prev = date;
    return { date, open: o, high: h, low: l, close: c, volume: v };
  });
}
export function returns(b: Bar[]) {
  const c = b.at(-1)!.close;
  return {
    week: pct(c, b.at(-6)!.close),
    month: pct(c, b.at(-21)!.close),
    prior: pct(b.at(-6)!.close, b.at(-11)!.close),
  };
}
export function same(a: Bar[], b: Bar[], n = 21) {
  return (
    a.length >= n &&
    b.length >= n &&
    a.slice(-n).every((x, i) => x.date === b[b.length - n + i].date)
  );
}
export const questions: Record<string, string> = {
  Breakout: "A close back below the old ceiling weakens the case.",
  "Failed breakout":
    "A sustained recovery above the failed high challenges the warning.",
  "Trend pullback":
    "A break below the 50-session mean would undermine the trend.",
  Momentum: "Check whether gains are isolated to a sector rebound.",
  "Volume shock":
    "A single block trade can inflate participation. Check subsequent turnover.",
  Compression: "A narrow range offers no direction. Wait for confirmation.",
  "Relative strength":
    "Check whether a falling benchmark explains the apparent lead.",
  "Distribution risk":
    "High volume can also reflect a one-off rebalance. Check follow-through.",
  "Failed breakdown":
    "A fresh close below the old floor would challenge the recovery.",
  "Oversold bounce": "A one-session bounce can fade within a longer downtrend.",
  "Gap reversal":
    "Verify the price history around corporate actions and check whether the reversal holds.",
  "Range expansion":
    "Check direction and follow-through. An unusually wide bar can mark exhaustion.",
};
export function methods(b: Bar[], ref: Bar[] = []) {
  if (b.length < 51) return [];
  const x = b.at(-1)!,
    prior = b.slice(-21, -1),
    high = Math.max(...prior.map((v) => v.high!)),
    low = Math.min(...prior.map((v) => v.low!)),
    previous = b.at(-2)!.close,
    p = x.close,
    r = returns(b),
    ma = mean(b.slice(-50).map((v) => v.close)),
    ratio = x.volume / mean(prior.map((v) => v.volume));
  const width = (v: Bar) => (v.high! - v.low!) / v.close;
  const tests = [
    p > high && ratio >= 1.5,
    x.high! > high && p < high,
    r.month > 5 && r.week < 0 && p > ma,
    r.week > 2 && r.month > 5 && p > ma,
    ratio >= 2,
    mean(b.slice(-5).map(width)) < 0.6 * mean(b.slice(-25, -5).map(width)),
    same(b, ref) && r.month - returns(ref).month >= 5,
    r.week < 0 && p < b.at(-2)!.close && ratio >= 2,
    x.low! < low && p > low,
    pct(previous, b.at(-7)!.close) <= -8 && p > previous && p < ma,
    x.open <= previous * 0.97 && p >= previous,
    width(x) >= 2 * mean(prior.map(width)) && width(x) > 0 && ratio >= 1.5,
  ];
  return Object.keys(questions).filter((_, i) => tests[i]);
}
export function history(b: Bar[], ref: Bar[], method: string, cost: number) {
  const cut = Math.floor(0.7 * b.length),
    results = [[], []] as number[][],
    base: number[] = [];
  const dates = new Map(ref.map((x, i) => [x.date, i]));
  for (let j = 0; j < 2; j++) {
    const from = j ? Math.max(50, cut) : 50,
      end = j ? b.length : cut;
    for (let i = from; i + 5 < end; i++) {
      const t = dates.get(b[i].date);
      if (
        !methods(
          b.slice(i - 50, i + 1),
          t == null ? [] : ref.slice(Math.max(0, t - 20), t + 1),
        ).includes(method)
      )
        continue;
      results[j].push(pct(b[i + 5].close, b[i + 1].open) - cost / 100);
      i += 4;
    }
    if (j)
      for (let i = from; i + 5 < end; i += 5)
        base.push(pct(b[i + 5].close, b[i + 1].open) - cost / 100);
  }
  return [...results, base].map((a) => ({
    n: a.length,
    avg: a.length ? mean(a) : null,
    positive: a.filter((x) => x > 0).length,
    worst: a.length ? Math.min(...a) : null,
  }));
}
export function outcome(
  c: Archive["cases"][number],
  b: Bar[],
  recorded: string,
  benchmark?: Bar[],
) {
  const anchor = b.find((x) => x.date === c.start);
  const i = b.findIndex((x) => x.date > recorded);
  if (
    !anchor ||
    anchor.close !== c.price ||
    i < 0 ||
    !b[i + 4] ||
    Date.parse(b[i].date) - Date.parse(recorded) > 5 * 86400000 ||
    b
      .slice(i + 1, i + 5)
      .some(
        (v, k) => Date.parse(v.date) - Date.parse(b[i + k].date) > 5 * 86400000,
      )
  )
    return null;
  if (benchmark) {
    const start = benchmark.findIndex((x) => x.date > recorded);
    if (
      start < 0 ||
      !benchmark[start + 4] ||
      b.slice(i, i + 5).some((bar, j) => bar.date !== benchmark[start + j].date)
    )
      return null;
  }
  return pct(b[i + 4].close, b[i].open);
}
