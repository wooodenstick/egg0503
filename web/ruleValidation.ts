import { methods, questions } from "./discoveryMetrics.ts";
import type { Bar } from "./market";

type Sample = { symbol: string; date: string; raw: number; match: boolean };
type Result = {
  n: number;
  dates: number;
  mean: number | null;
  baseline: number | null;
  stressed: number | null;
  worst: number | null;
  positive: number | null;
};
const mean = (values: number[]) =>
  values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
function averageDates(
  groups: Map<string, Sample[]>,
  cost: number,
  stress: number,
): Result {
  const signal: Sample[] = [];
  const daily: number[] = [],
    base: number[] = [];
  for (const rows of groups.values()) {
    const matches = rows.filter((row) => row.match);
    if (!matches.length) continue;
    signal.push(...matches);
    daily.push(mean(matches.map((row) => row.raw))!);
    base.push(mean(rows.map((row) => row.raw))!);
  }
  const value = mean(daily);
  const net = cost / 100;
  return {
    n: signal.length,
    dates: daily.length,
    mean: value == null ? null : value - net,
    baseline: base.length ? mean(base)! - net : null,
    stressed: value == null ? null : value - stress / 100,
    worst: daily.length ? Math.min(...daily) - net : null,
    positive: daily.length
      ? (daily.filter((v) => v > net).length / daily.length) * 100
      : null,
  };
}

export function validateRule(
  universe: Record<string, Bar[]>,
  benchmark: Bar[],
  rule: string,
  split: string,
  cost: number,
  stress: number,
) {
  if (
    !Object.hasOwn(questions, rule) ||
    !Number.isFinite(cost) ||
    !Number.isFinite(stress) ||
    cost < 0 ||
    stress < cost
  )
    throw Error("Invalid test settings.");
  const fit = new Map<string, Sample[]>(),
    holdout = new Map<string, Sample[]>();
  const anchor = new Map(benchmark.map((bar, i) => [bar.date, i]));
  const direction = ["Distribution risk", "Failed breakout"].includes(rule)
    ? -1
    : 1;
  const symbols = new Set<string>();
  let unknown = 0;
  for (const [symbol, bars] of Object.entries(universe)) {
    for (let i = 50; i + 5 < bars.length; i++) {
      const row = bars[i],
        end = bars[i + 5],
        later = row.date >= split;
      if (!later && end.date >= split) continue;
      const offset = anchor.get(row.date);
      if (offset == null || offset < 20 || !benchmark[offset + 5]) continue;
      const window = bars.slice(i - 50, i + 6);
      const contiguous = bars
        .slice(i - 20, i + 6)
        .every((bar, k) => bar.date === benchmark[offset - 20 + k].date);
      const comparable = window.every(
        (x, k) =>
          x.high != null &&
          x.low != null &&
          x.volume > 0 &&
          (!k ||
            (x.open / window[k - 1].close > 0.75 &&
              x.open / window[k - 1].close < 1.25)),
      );
      if (!contiguous || !comparable) {
        unknown++;
        continue;
      }
      const liquidity = mean(
        bars.slice(i - 20, i).map((x) => x.volume * x.close),
      );
      if (liquidity == null || liquidity < 1e7) continue;
      const raw = 100 * (end.close / bars[i + 1].open - 1) * direction;
      const match = methods(
        window.slice(0, 51),
        benchmark.slice(offset - 20, offset + 1),
      ).includes(rule);
      const group = later ? holdout : fit;
      const list = group.get(row.date) ?? [];
      list.push({ symbol, date: row.date, raw, match });
      group.set(row.date, list);
      symbols.add(symbol);
    }
  }
  function nonOverlapping(group: Map<string, Sample[]>) {
    let after = -1;
    const separated = new Map<string, Sample[]>();
    for (const date of [...group.keys()].sort()) {
      const idx = anchor.get(date)!;
      const rows = group.get(date)!;
      if (idx < after || !rows.some((r) => r.match)) continue;
      separated.set(date, rows);
      after = idx + 5;
    }
    return separated;
  }
  return {
    earlier: averageDates(nonOverlapping(fit), cost, stress),
    later: averageDates(nonOverlapping(holdout), cost, stress),
    symbols: symbols.size,
    excludedWindows: unknown,
    direction,
  };
}
