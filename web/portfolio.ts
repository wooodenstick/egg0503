export type AccountRow = {
  symbol: string;
  venue: string;
  product: string;
  quantity: number;
  average: number;
  pending?: number;
};

// The denominator only includes positive reported holding quantities.
// Pending delivery and net positions are intentionally independent.
export function analyse(holdings: AccountRow[], positions: AccountRow[]) {
  const seen = new Set<string>();
  const active = positions.filter((p) => p.quantity !== 0);
  const lines = holdings.map((h) => {
    const id = h.venue + "|" + h.symbol + "|" + h.product;
    const duplicate = seen.has(id);
    seen.add(id);
    const value = Math.round(h.quantity * h.average * 100);
    const usable =
      Number.isSafeInteger(h.quantity) &&
      h.quantity > 0 &&
      Number.isSafeInteger(value) &&
      value > 0;
    const overlap = active.some((p) => p.symbol === h.symbol);
    return { ...h, id, duplicate, overlap, cost: usable ? value : 0 };
  });
  const issue = lines.some(
    (x) =>
      x.duplicate ||
      !x.symbol.trim() ||
      !x.venue.trim() ||
      !x.product.trim() ||
      (!x.cost && x.quantity !== 0),
  );
  const sum = lines.reduce((total, x) => total + x.cost, 0);
  const total = !issue && Number.isSafeInteger(sum) && sum > 0 ? sum : null;
  const ranked = lines.filter((x) => x.cost).sort((a, b) => b.cost - a.cost);
  const pending = lines.filter((x) => x.pending).length;
  const overlaps = lines.filter((x) => x.overlap).length;
  return {
    total,
    ranked,
    issue: issue || !Number.isSafeInteger(sum),
    pending,
    overlaps,
    long: active.filter((x) => x.quantity > 0).length,
    short: active.filter((x) => x.quantity < 0).length,
  };
}
