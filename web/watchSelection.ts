import type { Book } from "./portfolio";
export function watchedLevels(book?: Book) {
  const choices = new Map<string, { symbol: string; reference?: string }>();
  for (const symbol of book?.watch ?? []) choices.set(symbol, { symbol });
  const seen = new Set<string>();
  for (const d of [...(book?.candidateDecisions ?? [])].sort((a, b) =>
    b.created.localeCompare(a.created),
  )) {
    if (seen.has(d.symbol)) continue;
    seen.add(d.symbol);
    if (d.decision !== "Watch") continue;
    const reference = book?.editions
      ?.find((e) => e.id === d.edition)
      ?.cases.find((c) => c.symbol === d.symbol)?.start;
    choices.set(d.symbol, { symbol: d.symbol, reference });
  }
  return [...choices.values()];
}
