import { checks, type Book, type PortfolioSnapshot } from "./portfolio.ts";

type Destination = "Portfolio" | "Discovery" | "Notebook";
export type Step = {
  title: string;
  detail: string;
  page: Destination;
  link: string;
};
export type DailyPlan = { headline: string; reason: string; steps: Step[] };

export function dailyPlan(
  book: Book | undefined,
  snapshot: PortfolioSnapshot | undefined,
  today: string,
  afterClose: boolean,
): DailyPlan {
  if (!snapshot || !book)
    return {
      headline: "Check your data first",
      reason: !snapshot
        ? "A current Kite snapshot is needed to review holdings and exposure."
        : "The private journal is still unavailable. Your saved limits and decisions cannot be checked.",
      steps: [
        !snapshot
          ? {
              title: "Refresh your Kite snapshot",
              detail: "Check the connection and refresh the edition.",
              page: "Portfolio",
              link: "Open Portfolio",
            }
          : {
              title: "Check the journal",
              detail:
                "Open Notebook and check whether the journal can be unlocked.",
              page: "Notebook",
              link: "Open Notebook",
            },
      ],
    };

  const notes = book.notes.filter(
    (note, i) =>
      book.notes.findIndex((other) => other.security === note.security) === i,
  );
  const flags = notes
    .flatMap((note) => {
      const holding = snapshot.holdings.find(
        (h) => [h.venue, h.symbol, h.product].join("|") === note.security,
      );
      const review = book.reviews.find((r) => r.entry === note.id);
      const limit = checks(note, holding?.last ?? null, today);
      const verified =
        review &&
        review.result !== "Unresolved" &&
        review.process !== "Unassessed" &&
        review.created.slice(0, 10) >= note.due;
      const priority =
        limit.breached || limit.over
          ? 0
          : !holding || holding.quantity !== note.quantity
            ? 1
            : limit.due && !verified
              ? 2
              : holding.last == null
                ? 3
                : 4;
      const messages = [
        limit.breached
          ? "The last reported price is at or below your recorded floor. Check the current quote in Kite and review the thesis."
          : "Your recorded loss budget needs review against the latest portfolio snapshot.",
        "The holding or its quantity differs from your saved plan. Reconcile it before relying on the plan.",
        "Your recorded review date has arrived. Check the evidence and write down what changed.",
        "Kite did not supply a price for this holding. Check it before assessing your price floor.",
      ];
      return priority < 4
        ? [{ symbol: note.symbol, priority, detail: messages[priority] }]
        : [];
    })
    .sort(
      (a, b) => a.priority - b.priority || a.symbol.localeCompare(b.symbol),
    );
  if (flags.length)
    return {
      headline: "Review existing exposure first",
      reason:
        flags.length +
        " saved " +
        (flags.length === 1 ? "plan needs" : "plans need") +
        " attention before you consider additional risk.",
      steps: flags
        .slice(0, 3)
        .map((flag) => ({
          title: "Review " + flag.symbol,
          detail: flag.detail,
          page: "Portfolio",
          link: "Open Portfolio",
        })),
    };

  const due = (book.candidateDecisions ?? []).find(
    (x) =>
      x.decision !== "Pass" &&
      x.review <= today &&
      !(book.candidateDecisions ?? []).some((y) => y.supersedes === x.id),
  );
  if (due)
    return {
      headline: "Finish the review on " + due.symbol,
      reason:
        "Your recorded review date has arrived. Start with the original case and check what would invalidate it.",
      steps: [
        {
          title: "Read your original decision",
          detail:
            "Check the source, the strongest objection and the condition you set before updating the record.",
          page: "Discovery",
          link: "Open saved editions",
        },
      ],
    };

  const latest = book.editions
    ?.slice()
    .sort((a, b) => b.created.localeCompare(a.created))[0];
  const current = latest?.date === today;
  const sufficient =
    latest && latest.requested > 0 && latest.usable / latest.requested >= 0.8;
  if (current && sufficient && latest.cases.length) {
    const decisions = book.candidateDecisions ?? [];
    const symbol = latest.cases.find(
      (c) =>
        !decisions.some(
          (d) => d.edition === latest.id && d.symbol === c.symbol,
        ),
    )?.symbol;
    if (symbol)
      return {
        headline: "Investigate " + symbol,
        reason:
          "It is the first unreviewed name from today’s saved edition. Check the rule and the strongest competing explanation before deciding whether it deserves a watch.",
        steps: [
          {
            title: "Check the original evidence",
            detail:
              "Open the saved edition, review the candle date and read the company filing if one applies.",
            page: "Discovery",
            link: "Open Discovery",
          },
          {
            title: "Record Watch, Investigate or Pass",
            detail:
              "Write down your trigger, invalidation and next review date. Check portfolio and liquidity limits before considering new exposure.",
            page: "Discovery",
            link: "Open saved editions",
          },
        ],
      };
    return {
      headline: "Monitor your recorded decisions",
      reason: "You’ve reviewed every candidate in today’s saved edition.",
      steps: [
        {
          title: "Wait for a recorded trigger",
          detail:
            "Reopen a case when a new filing, price move or scheduled review changes the evidence.",
          page: "Discovery",
          link: "Review saved decisions",
        },
      ],
    };
  }
  if (current && sufficient && latest.tested > 0)
    return {
      headline: "Wait for a better setup",
      reason:
        "Today’s saved edition returned no rule matches across " +
        latest.tested +
        " usable histories.",
      steps: [
        {
          title: "Record the no-setup day",
          detail: "Log what the scan found and review it at your next session.",
          page: "Notebook",
          link: "Open Notebook",
        },
      ],
    };
  if (current && sufficient)
    return {
      headline: "Check the candle coverage",
      reason:
        "The quote sweep completed, but there were no usable histories for research.",
      steps: [
        {
          title: "Review the history exclusions",
          detail:
            "Check the session dates, liquidity exclusions and the number of histories attempted.",
          page: "Discovery",
          link: "Open Discovery",
        },
      ],
    };
  if (current)
    return {
      headline: "Wait for reliable market data",
      reason:
        "The saved scan had insufficient quote coverage. Refresh coverage before relying on the shortlist.",
      steps: [
        {
          title: "Check scan coverage",
          detail:
            "Confirm the quote date and the comparable-versus-requested count.",
          page: "Discovery",
          link: "Open Discovery",
        },
      ],
    };
  return {
    headline: afterClose ? "Run the closing scan" : "Wait for the closing scan",
    reason:
      "There’s no saved edition with quotes dated today. On a trading day, run Discovery after 4:15 pm IST. On a market holiday, review the last saved edition.",
    steps: [
      {
        title: afterClose ? "Check market coverage" : "Review the last edition",
        detail:
          "Check quote and candle dates. Save a new edition only after the data is ready.",
        page: "Discovery",
        link: "Open Discovery",
      },
    ],
  };
}
