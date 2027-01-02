export type AccountRow = {
  symbol: string;
  venue: string;
  product: string;
  quantity: number;
  average: number;
  pending?: number;
  previousClose?: number | null;
  last?: number | null;
  pnl?: number | null;
  pledged?: number | null;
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

export type PortfolioSnapshot = {
  stableKey?: string;
  context?: {
    symbols: Record<string, string>;
    edition: string;
    headlines: string[];
  };
  historyEnabled?: boolean;
  asOf: string;
  remaining: number;
  holdings: AccountRow[];
  positions: AccountRow[];
  balance?: number | null;
  rawCash?: number | null;
  journalKey?: string;
};
export function report(s: PortfolioSnapshot) {
  const a = analyse(s.holdings, s.positions);
  const marked = a.ranked.map((r) => ({
    ...r,
    mark: r.last && r.last > 0 ? Math.round(r.quantity * r.last * 100) : null,
  }));
  const complete =
    !!a.total && marked.every((r) => r.mark !== null && r.mark > 0);
  const value = complete ? marked.reduce((n, r) => n + r.mark!, 0) : null;
  const base = value ?? a.total;
  const weights = marked
    .map((r) => ({
      ...r,
      weight: base ? (value ? r.mark! : r.cost) / base : null,
    }))
    .sort((x, y) => (y.weight ?? 0) - (x.weight ?? 0));
  const hhi = base ? weights.reduce((sum, x) => sum + x.weight! ** 2, 0) : null;
  return {
    ...a,
    value,
    base,
    weights,
    effective: hhi ? 1 / hhi : null,
    pledged: s.holdings.filter((h) => h.pledged && h.pledged > 0).length,
  };
}
export function compare(
  capital: number,
  stay: number,
  alternative: number,
  costs: number,
  hurdle: number,
) {
  if (
    ![capital, stay, alternative, costs, hurdle].every(Number.isFinite) ||
    capital <= 0 ||
    costs < 0 ||
    costs >= capital ||
    hurdle < 0 ||
    stay < -100 ||
    alternative < -100
  )
    return null;
  const net =
    (capital - costs) * (1 + alternative / 100) - capital * (1 + stay / 100);
  const required = (capital * hurdle) / 100;
  return {
    net,
    required,
    clears: net > required + 0.005,
    breakEven:
      100 * ((capital * (1 + stay / 100) + required) / (capital - costs) - 1),
  };
}
export type Thesis = {
  id: string;
  root: string;
  security: string;
  symbol: string;
  created: string;
  due: string;
  decision: string;
  caseFor: string;
  against: string;
  invalid: string;
  revision: string;
  floor: number;
  budget: number;
  realised?: number;
  price: number | null;
  quantity: number;
  asOf: string;
};
export type Review = {
  id: string;
  entry: string;
  created: string;
  result: string;
  process: string;
  evidence: string;
  lesson: string;
  price: number | null;
  asOf: string;
};
export type Exchange = {
  id: string;
  thread: string;
  created: string;
  question: string;
  subject: string;
  answer: string;
  sources: string[];
};
export type ResearchNote = {
  symbol: string;
  published: string;
  added: string;
  source: string;
  finding: string;
};
export type Book = {
  filings?: import("./Filings").Filing[];
  candidateDecisions?: import("./CandidateDesk").CandidateDecision[];
  editionReviews?: import("./CandidateDesk").EditionReview[];
  editions?: import("./discoveryMetrics").Archive[];
  trials?: TrialEntry[];
  watch?: string[];
  investigations?: Investigation[];
  notes: Thesis[];
  reviews: Review[];
  chats?: Exchange[];
  research?: ResearchNote[];
};
export type TrialEntry = {
  id: string;
  created: string;
  start: string;
  day: string;
  minutes: number;
  result: string;
  reason: string;
  symbols: string[];
};
export function window31(start: string, day: string) {
  const first = Date.parse(start + "T00:00:00Z");
  return {
    index: 1 + (Date.parse(day + "T00:00:00Z") - first) / 86400000,
    end: new Date(first + 30 * 86400000).toISOString().slice(0, 10),
  };
}
export type Investigation = {
  id: string;
  symbol: string;
  created: string;
  due: string;
  source: string;
  event: string;
  observed: string;
  hypothesis: string;
  against: string;
  reject: string;
  action: string;
  supersedes?: string;
};
export function checks(note: Thesis, quote: number | null, today: string) {
  const due = note.due <= today;
  const breached = quote != null && quote <= note.floor;
  const downside =
    quote == null ? null : Math.max(0, quote - note.floor) * note.quantity;
  return {
    due,
    breached,
    downside,
    over:
      (note.realised ?? 0) >= note.budget ||
      (downside != null &&
        downside + (note.realised ?? 0) > note.budget + 0.005),
  };
}
