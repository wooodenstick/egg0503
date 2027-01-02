import type { Book, PortfolioSnapshot, Exchange } from "./portfolio";
export const rules = [
  "Protect long-term risk-adjusted growth. There is no monthly trade quota.",
  "Challenge the strongest opposing case. Treat user claims and journal entries as unverified.",
  "Compare staying put and cash after friction. Keep the original risk budget and every invalidation test.",
  "Only independently validated, owner-approved methods may inform real trades. None are active. No orders.",
];
type Context = {
  book: Book;
  s: PortfolioSnapshot;
  thread: string;
  question: string;
  now: string;
};
export interface ResearchProvider {
  answer(c: Context): Pick<Exchange, "answer" | "sources" | "subject">;
}
const amount = (n: number | null | undefined) =>
  n == null
    ? "unavailable"
    : n.toLocaleString("en-IN", { style: "currency", currency: "INR" });
const words = (s: string) =>
  s
    .toUpperCase()
    .match(/[A-Z0-9&.-]+/g)
    ?.map((w) => w.replace(/[.-]+$/, "")) ?? [];
const trim = (s: string) => (s.length > 220 ? s.slice(0, 217) + "…" : s);
export const privateResearch: ResearchProvider = {
  answer({ book, s, thread, question, now }) {
    const q = question.toLowerCase(),
      terms = words(question);
    const prior = book.chats ?? [];
    const same = prior.find((x) => x.thread === thread);
    const symbols = new Set([
      "BSE",
      ...Object.keys(s.context?.symbols ?? {}),
      ...(book.watch ?? []),
      ...(book.investigations ?? []).map((x) => x.symbol),
      ...(book.filings ?? []).map((x) => x.symbol),
      ...(book.candidateDecisions ?? []).map((x) => x.symbol),
      ...s.holdings.map((x) => x.symbol),
      ...book.notes.map((n) => n.symbol),
      ...(book.research ?? []).map((n) => n.symbol),
      ...prior.map((x) => x.subject).filter((x) => x !== "Portfolio"),
    ]);
    const named =
      terms.find((t) => symbols.has(t)) ??
      question.match(/\$([a-zA-Z][a-zA-Z0-9&.-]*)/)?.[1]?.toUpperCase();
    const general =
      /portfolio|concentration|cash balance|review list|my holdings|available funds/.test(
        q,
      );
    const subject =
      named ?? (general ? "Portfolio" : (same?.subject ?? "Portfolio"));
    const security = subject !== "Portfolio";
    const related = prior.filter((x) => x.subject === subject).slice(0, 3);
    const notes = book.notes.filter((n) => !security || n.symbol === subject);
    const note = notes[0];
    const reviews = book.reviews.filter((v) =>
      notes.some((n) => n.id === v.entry),
    );
    const rows = s.holdings.filter((x) => x.symbol === subject);
    const holding = rows.length === 1 ? rows[0] : undefined;
    const sources = [
      "Kite Personal · retrieved " + s.asOf + " · delayed prices possible",
      "Golden Egg policy · no approved live methods",
    ];
    const parts: string[] = [];
    const filing = book.filings?.find(
      (x) => x.symbol === subject && x.published <= now.slice(0, 10),
    );
    if (filing) {
      parts.push(
        "Owner-recorded filing · " +
          filing.kind +
          " · " +
          filing.published +
          ". " +
          trim(filing.fact) +
          " Unresolved · " +
          trim(filing.uncertainty),
      );
      sources.push("Filing reference · " + filing.url);
    }
    const decision = book.candidateDecisions?.find((x) => x.symbol === subject);
    if (decision) {
      parts.push(
        "Recorded research decision · " +
          decision.decision +
          ". Evidence · " +
          trim(decision.evidence) +
          ". Strongest objection · " +
          trim(decision.against) +
          ". Invalidation · " +
          trim(decision.invalidation) +
          ". Review by " +
          decision.review +
          ".",
      );
      sources.push(
        "Owner journal · " +
          decision.created.slice(0, 10) +
          " · " +
          trim(decision.source),
      );
    }
    const observation = Object.hasOwn(s.context?.symbols ?? {}, subject)
      ? s.context?.symbols[subject]
      : undefined;
    if (observation) {
      parts.push(
        "Research snapshot · " +
          observation +
          ". Verify adjustments, recency and sector-relative performance. This does not identify a catalyst.",
      );
      sources.push("Session research · " + subject);
    }
    const investigation = book.investigations?.find(
      (x) => x.symbol === subject,
    );
    if (investigation) {
      parts.push(
        "Owner hypothesis, unverified · " +
          trim(investigation.hypothesis) +
          "\nObjection · " +
          trim(investigation.against) +
          "\nReject if · " +
          trim(investigation.reject),
      );
      sources.push(
        investigation.source + " · recorded " + investigation.created,
      );
    }
    if (
      s.context &&
      /news|market|crude|oil|energy|policy|rates|feed|copper|announcement|catalyst|commodity/i.test(
        q,
      )
    ) {
      parts.push(
        "Coverage · " +
          s.context.edition +
          ". Reading-only sources are excluded from answers.",
      );
      const keys = terms.filter(
        (t) =>
          t.length > 2 &&
          ![
            "HOW",
            "THE",
            "WHAT",
            "ANY",
            "NEWS",
            "FOR",
            "AND",
            "WITH",
            "TODAY",
            "HAS",
            "FROM",
            "ABOUT",
            "THIS",
            "ARE",
            "THERE",
          ].includes(t),
      );
      const hits = s.context.headlines
        .filter((line) => {
          const title = words(line.split(" · ")[2] ?? "");
          return security
            ? title.includes(subject)
            : keys.some((t) => title.includes(t));
        })
        .slice(0, 3);
      if (hits.length) {
        parts.push(
          "Possible headline matches. Verify the original before attributing any move.\n" +
            hits.join("\n"),
        );
        sources.push("First-party energy releases · keyword matches only");
      } else
        parts.push(
          "No matching timed first-party release here. Coverage is incomplete.",
        );
    }
    const day = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Kolkata",
    }).format(new Date(now));
    const latest = notes.filter(
      (x, i) => notes.findIndex((n) => n.security === x.security) === i,
    );
    if (security) {
      parts.push(
        holding
          ? subject +
              " · " +
              holding.quantity +
              " units reported. Average " +
              amount(holding.average) +
              ". Last reported " +
              amount(holding.last) +
              "."
          : rows.length
            ? "Several rows match " +
              subject +
              ". Reconcile the venue and product before estimating risk."
            : subject +
              " is absent from the current holdings snapshot. That tells us nothing about its valuation.",
      );
      if (s.positions.some((x) => x.symbol === subject))
        parts.push(
          "An open position also matches this symbol. It has not been added to holdings.",
        );
      if (subject === "BSE" || /high|ath\b|dip|cheap/.test(q)) {
        parts.push(
          "I cannot verify the all-time high or today’s discount. That requires a dated, corporate-action-adjusted history and a comparable current price. The prior peak may itself have reflected excessive expectations.",
        );
        if (subject === "BSE")
          parts.push(
            "For BSE Ltd, test whether transaction volumes and earnings quality support the price. Compare fee trends, competition from NSE and changes in derivatives rules against dated filings. There are no verified filings or news in this session.",
          );
      } else if (!observation)
        parts.push(
          "No verified valuation, price history or catalyst is available. Compare the latest filing with earlier expectations and check whether deteriorating cash generation contradicts the thesis.",
        );
    } else {
      const valid = s.holdings.filter((x) => x.quantity > 0);
      const sum = valid.reduce((t, h) => t + h.quantity * h.average, 0);
      const largest = valid
        .slice()
        .sort((a, b) => b.average * b.quantity - a.average * a.quantity)[0];
      parts.push(
        s.holdings.length +
          " holding rows · " +
          s.positions.length +
          " open net positions · available balance " +
          amount(s.balance) +
          ". Balance alone does not establish buying power.",
      );
      if (
        largest &&
        sum > 0 &&
        valid.every((x) => x.average > 0) &&
        s.holdings.every((x) => x.quantity >= 0) &&
        new Set(valid.map((x) => x.symbol)).size === valid.length
      )
        parts.push(
          largest.symbol +
            " represents " +
            ((100 * largest.quantity * largest.average) / sum).toFixed(1) +
            "% of recorded cost. This excludes pending delivery, cash and positions. A fund can include many securities.",
        );
      if (!general && !/risk|journal|review|decision|thes|lesson/.test(q))
        parts.push(
          "I cannot reliably identify a security or answer a general research question from this snapshot alone. Use a ticker such as $BSE, or ask about your journal, concentration or available balance.",
        );
    }
    if (
      note &&
      (security || /thes|journal|review|decision|risk|lesson/.test(q))
    ) {
      const original = notes.find((n) => n.id === note.root);
      parts.push(
        "Recorded view · " +
          note.symbol +
          " · " +
          note.decision +
          ". " +
          trim(note.caseFor) +
          "\nOpposing case · " +
          trim(note.against) +
          "\nInvalidation · " +
          trim(note.invalid) +
          ". Review " +
          note.due +
          ".",
      );
      sources.push("Owner thesis · " + note.created + " · self-reported");
      if (original && original.id !== note.id) {
        parts.push(
          "Original view · " +
            trim(original.caseFor) +
            "\nReason for revision · " +
            trim(note.revision),
        );
        sources.push("Original · " + original.created);
      }
      if (security) {
        parts.push(
          "Recorded floor " +
            amount(note.floor) +
            " · budget " +
            amount(note.budget) +
            " · remaining after realised loss " +
            amount(Math.max(0, note.budget - (note.realised ?? 0))) +
            ". " +
            (holding?.last == null || holding.quantity !== note.quantity
              ? "Recheck quantity and price."
              : holding.last <= note.floor
                ? "The reported price is at or below the floor. Reassess the thesis."
                : "Distance to the floor at the recorded size is " +
                  amount((holding.last - note.floor) * note.quantity) +
                  ". Gaps and fees can increase loss."),
        );
      }
    }
    if (/due|review|invalidat/.test(q)) {
      const due = latest.filter(
        (n) =>
          n.due <= day &&
          !reviews.some(
            (v) =>
              v.entry === n.id &&
              v.result !== "Unresolved" &&
              v.process !== "Unassessed" &&
              new Intl.DateTimeFormat("sv-SE", {
                timeZone: "Asia/Kolkata",
              }).format(new Date(v.created)) >= n.due,
          ),
      );
      parts.push(
        due.length
          ? "Due for review · " + due.map((n) => n.symbol).join(", ")
          : "No outstanding dated review found for this scope on this device.",
      );
    }
    if (reviews.length) {
      const v = reviews[0];
      parts.push(
        "Last review · " +
          v.result +
          " / " +
          v.process +
          ". Untested lesson · " +
          trim(v.lesson),
      );
      sources.push("Owner review · " + v.created + " · not validated");
    }
    const references = (book.research ?? [])
      .filter(
        (n) => n.symbol === subject && n.published <= day && n.added <= now,
      )
      .sort((a, b) => b.published.localeCompare(a.published))
      .slice(0, 3);
    for (const n of references) {
      parts.push(
        "Research note · " +
          n.published +
          " · unverified owner summary\n" +
          trim(n.finding),
      );
      sources.push(
        n.source + " · published " + n.published + " · added " + n.added,
      );
    }
    if (related.length) {
      const last = related[0];
      parts.push(
        "Earlier question · “" +
          trim(last.question) +
          "”" +
          (/change|since|remember|previous/.test(q)
            ? " I cannot establish a change in market conditions without comparable dated evidence."
            : ""),
      );
      sources.push(
        ...related.map((x) => "Private conversation · " + x.created),
      );
    }
    if (
      /buy|sell|add|reduce|position size|enter|exit|switch|recommend|should|predict/.test(
        q,
      )
    )
      parts.push(
        "No trade recommendation. Compare waiting with the proposed change after fees, remaining upside and downside. Independent risk checks and method approval are required.",
      );
    return { subject, sources, answer: parts.join("\n\n") };
  },
};
