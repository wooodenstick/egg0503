import React, { useState } from "react";
import type { Book } from "./portfolio";
import type { Archive } from "./discoveryMetrics";
import { Filings } from "./Filings";

export type CandidateDecision = {
  id: string;
  created: string;
  edition: string;
  symbol: string;
  decision: "Investigate" | "Pass" | "Watch";
  source: string;
  evidence: string;
  against: string;
  trigger: string;
  invalidation: string;
  review: string;
  outcome?: string;
  lesson?: string;
  supersedes?: string;
  tradePlan?: { entry: string; risk: number; exit: string };
};
export type EditionReview = {
  id: string;
  created: string;
  edition: string;
  returns: Record<string, number>;
};
type Props = {
  entry: Archive;
  book: Book;
  save: (next: Book, msg: string) => Promise<boolean>;
  busy: boolean;
};
export function CandidateDesk({ entry, book, save, busy }: Props) {
  const names = [...new Set(entry.cases.map((c) => c.symbol))];
  const [symbol, pick] = useState(names[0] ?? "");
  const [notice, setNotice] = useState("");
  const all = book.candidateDecisions ?? [];
  const records = all.filter(
    (x) => x.edition === entry.id && x.symbol === symbol,
  );
  const last = records[0];
  const seen = (book.editionReviews ?? []).find((x) => x.edition === entry.id);
  const gross = seen?.returns[symbol];
  if (!names.length)
    return (
      <p>No candidates to annotate. This edition still records coverage.</p>
    );
  return (
    <div className="folio">
      <h3>Record your decision</h3>
      <label>
        Security{" "}
        <select
          value={symbol}
          onChange={(e) => {
            pick(e.target.value);
            setNotice("");
          }}
        >
          {names.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <Filings
        key={symbol}
        symbol={symbol}
        book={book}
        save={save}
        busy={busy}
      />
      <p>
        {entry.cases
          .filter((x) => x.symbol === symbol)
          .map((x) => x.method)
          .join(" / ")}{" "}
        · observed through {entry.cases.find((x) => x.symbol === symbol)?.start}
      </p>
      {gross != null && (
        <p>
          Recorded five-session outcome · {gross.toFixed(2)}% before costs.
          Assess it against your original thesis separately.
        </p>
      )}
      <form
        key={symbol + (last?.id ?? "")}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            v = (k: string) => String(f.get(k) ?? "").trim();
          if (
            [
              "source",
              "evidence",
              "against",
              "trigger",
              "invalidation",
              "review",
            ].some((k) => !v(k))
          ) {
            setNotice(
              "Complete the evidence, trigger, invalidation and review fields.",
            );
            return;
          }
          if (last && (!v("lesson") || !v("outcome"))) {
            setNotice(
              "Describe the new evidence and identify its effect on the prior case.",
            );
            return;
          }
          const risk = Number(v("riskBudget"));
          const hasTradePlan = !!(
            v("entryCondition") ||
            v("riskBudget") ||
            v("exitCondition")
          );
          const firstBudget = records
            .slice()
            .reverse()
            .find((x) => x.tradePlan)?.tradePlan?.risk;
          if (
            hasTradePlan &&
            (!v("entryCondition") ||
              !v("exitCondition") ||
              !Number.isFinite(risk) ||
              risk <= 0 ||
              (firstBudget != null && risk > firstBudget))
          ) {
            setNotice(
              "Complete the entry, exit and loss ceiling together. Keep revisions within the original loss ceiling.",
            );
            return;
          }
          const row: CandidateDecision = {
            id: crypto.randomUUID(),
            created: new Date().toISOString(),
            edition: entry.id,
            symbol,
            decision: v("decision") as CandidateDecision["decision"],
            source: v("source"),
            evidence: v("evidence"),
            against: v("against"),
            trigger: v("trigger"),
            invalidation: v("invalidation"),
            review: v("review"),
            lesson: v("lesson"),
            outcome: v("outcome"),
            supersedes: last?.id,
            tradePlan: hasTradePlan
              ? { entry: v("entryCondition"), risk, exit: v("exitCondition") }
              : undefined,
          };
          setNotice(
            (await save(
              { ...book, candidateDecisions: [row, ...all] },
              "Candidate decision recorded.",
            ))
              ? "Saved. Prior entries remain available."
              : "Save failed. Refresh the journal before retrying.",
          );
        }}
      >
        <p>
          These are your research judgments. Use the original filing or data
          link where available. Enter “Unverified” when the cause is unknown. A
          price flag alone does not explain why the stock moved.
        </p>
        <div className="pair">
          <label>
            Decision
            <select name="decision" defaultValue={last?.decision}>
              <option>Investigate</option>
              <option>Watch</option>
              <option>Pass</option>
            </select>
          </label>
          <label>
            Review by
            <input
              type="date"
              name="review"
              defaultValue={last?.review}
              required
            />
          </label>
          <label>
            Source and publication date
            <input
              name="source"
              maxLength={400}
              defaultValue={last?.source}
              required
            />
          </label>
          <label>
            What would justify reconsidering?
            <input
              name="trigger"
              maxLength={500}
              defaultValue={last?.trigger}
              required
            />
          </label>
          <label>
            Evidence for your view
            <textarea
              name="evidence"
              maxLength={1600}
              defaultValue={last?.evidence}
              required
            />
          </label>
          <label>
            Strongest evidence against it
            <textarea
              name="against"
              maxLength={1600}
              defaultValue={last?.against}
              required
            />
          </label>
          <label>
            Price, thesis or time invalidation
            <textarea
              name="invalidation"
              maxLength={800}
              defaultValue={last?.invalidation}
              required
            />
          </label>
          {last && (
            <>
              <label>
                Effect on prior case
                <select name="outcome" required>
                  <option>Unresolved</option>
                  <option>Supported</option>
                  <option>Rejected</option>
                </select>
              </label>
              <label>
                New evidence and lesson
                <textarea name="lesson" maxLength={1600} required />
              </label>
            </>
          )}
        </div>
        <details>
          <summary>Optional entry, risk and exit plan</summary>
          <p>
            Use this when you have a confirmed entry condition, a loss ceiling
            you chose and an exit plan. Check cash, portfolio exposure and
            stressed sizing in Research → Independent risk check.
          </p>
          <div className="pair">
            <label>
              Entry condition
              <textarea
                name="entryCondition"
                maxLength={800}
                defaultValue={last?.tradePlan?.entry}
              />
            </label>
            <label>
              Maximum planned loss · ₹
              <input
                name="riskBudget"
                type="number"
                min="0.01"
                step="0.01"
                defaultValue={last?.tradePlan?.risk}
              />
            </label>
            <label>
              Exit plan · price, thesis, time or profit-taking
              <textarea
                name="exitCondition"
                maxLength={1200}
                defaultValue={last?.tradePlan?.exit}
              />
            </label>
          </div>
        </details>
        <button disabled={busy}>
          {last ? "Append review or revision" : "Save decision"}
        </button>
      </form>
      <p role="status">{notice}</p>
      {records.map((r) => (
        <details key={r.id}>
          <summary>
            {r.decision} · {r.created.slice(0, 10)}{" "}
            {r.outcome && "· " + r.outcome}
          </summary>
          <p>
            {r.source} · review by {r.review}
          </p>
          <p>{r.evidence}</p>
          <p>Against · {r.against}</p>
          <p>Reconsider if · {r.trigger}</p>
          <p>Invalidate if · {r.invalidation}</p>
          {r.lesson && <p>New evidence · {r.lesson}</p>}
        </details>
      ))}
    </div>
  );
}
