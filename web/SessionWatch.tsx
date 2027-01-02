import React from "react";
import type { Book } from "./portfolio";
import { questions } from "./discoveryMetrics";

export function SessionWatch({
  book,
  today,
  open,
}: {
  book?: Book;
  today: string;
  open: (page: string) => void;
}) {
  const edition = book?.editions
    ?.slice()
    .sort((a, b) => b.created.localeCompare(a.created))[0];
  if (!edition?.date || !edition.cases.length) return null;
  const good =
    edition.requested > 0 && edition.usable / edition.requested >= 0.8;
  const age = (Date.parse(today) - Date.parse(edition.date)) / 86400000;
  const currentEnough = Number.isFinite(age) && age >= 0 && age <= 5;
  if (!good || !currentEnough)
    return (
      <p>
        Saved shortlist from {edition.date} needs a fresh coverage check before
        you use it for a session plan.{" "}
        <button onClick={() => open("Discovery")}>Open Discovery ↗</button>
      </p>
    );
  const groups = new Map<string, typeof edition.cases>();
  for (const c of edition.cases) {
    const list = groups.get(c.symbol) ?? [];
    list.push(c);
    groups.set(c.symbol, list);
  }
  return (
    <section>
      <h3>Session watch plan</h3>
      <p>
        Saved NSE edition · {edition.date} · {groups.size} names. Check new
        filings and current quotes before relying on this plan.
      </p>
      {[...groups].map(([symbol, cases]) => {
        const record = book?.candidateDecisions?.find(
          (d) => d.edition === edition.id && d.symbol === symbol,
        );
        const warning = cases.some(
          (c) =>
            c.method === "Distribution risk" || c.method === "Failed breakout",
        );
        const prepared =
          record?.tradePlan && record.decision !== "Pass"
            ? record.tradePlan
            : undefined;
        return (
          <details
            key={symbol}
            open={groups.size <= 5 && record?.decision !== "Pass"}
          >
            <summary>
              {symbol} ·{" "}
              {record?.decision ??
                (warning ? "Downside review" : "Investigate")}{" "}
              · {cases.map((c) => c.method).join(" / ")}
            </summary>
            <p>Candle through {cases[0].start}.</p>
            {record?.decision === "Pass" ? (
              <p>
                Pass recorded. Reopen only if material evidence changes the
                case.
              </p>
            ) : (
              <>
                <p>
                  <strong>What to check</strong> ·{" "}
                  {record?.trigger ??
                    cases
                      .map((c) => questions[c.method])
                      .filter(Boolean)
                      .join(" ")}
                </p>
                <p>
                  <strong>Entry</strong> ·{" "}
                  {prepared?.entry ??
                    "No entry condition recorded. Keep this at the research stage."}
                </p>
                <p>
                  <strong>Risk</strong> ·{" "}
                  {prepared
                    ? "Your planned maximum loss is ₹" +
                      prepared.risk.toLocaleString("en-IN") +
                      ". Confirm stressed sizing and portfolio capacity."
                    : "No loss ceiling recorded."}
                </p>
                <p>
                  <strong>Exit or review</strong> ·{" "}
                  {prepared?.exit ??
                    record?.invalidation ??
                    "Define the price, thesis or time condition before considering an entry."}
                </p>
                {record?.review && <p>Review by {record.review}.</p>}
              </>
            )}
          </details>
        );
      })}
      <button onClick={() => open("Discovery")}>
        Edit a plan in the saved edition ↗
      </button>
      <button onClick={() => open("Research")}>Independent risk check ↗</button>
    </section>
  );
}
