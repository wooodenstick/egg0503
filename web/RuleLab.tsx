import React, { useState } from "react";
import type { Bar } from "./market";
import { questions } from "./discoveryMetrics";
import { validateRule } from "./ruleValidation";

const pct = (x: number | null) => (x == null ? "—" : x.toFixed(2) + "%");
export function RuleLab({
  histories,
  benchmark,
  sample,
}: {
  histories: Record<string, Bar[]>;
  benchmark: Bar[];
  sample: string;
}) {
  const [result, show] = useState<{
    report: ReturnType<typeof validateRule>;
    rule: string;
    split: string;
    cost: number;
    stress: number;
  }>();
  const count = Object.keys(histories).length;
  return (
    <details>
      <summary>Validate a rule across stocks</summary>
      <p>
        {sample} · {count} loaded equities. Set the split and costs before
        looking at the results. The study matches sessions to Nifty 50 or your
        selected benchmark, screens historical liquidity at the signal date, and
        groups same-day matches. It skips overlapping five-session outcome
        windows.
      </p>
      {!benchmark.length && (
        <p>Load a benchmark with comparable dates to run this study.</p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            rule = String(f.get("rule")),
            split = String(f.get("split")),
            cost = Number(f.get("cost")),
            stress = Number(f.get("stress"));
          if (stress < cost) {
            e.currentTarget
              .querySelector<HTMLInputElement>('[name="stress"]')
              ?.focus();
            show(undefined);
            return;
          }
          show({
            report: validateRule(
              histories,
              benchmark,
              rule,
              split,
              cost,
              stress,
            ),
            rule,
            split,
            cost,
            stress,
          });
        }}
      >
        <div className="pair">
          <label>
            Rule
            <select name="rule">
              {Object.keys(questions).map((rule) => (
                <option key={rule}>{rule}</option>
              ))}
            </select>
          </label>
          <label>
            First later-window date
            <input
              type="date"
              name="split"
              min={benchmark[0]?.date}
              max={benchmark.at(-1)?.date}
              required
            />
          </label>
          <label>
            Round-trip cost · basis points
            <input type="number" name="cost" min={0} max={999} required />
          </label>
          <label>
            Higher stress cost · basis points
            <input type="number" name="stress" min={0} max={999} required />
          </label>
        </div>
        <button disabled={!benchmark.length || !count}>
          Run chronological comparison
        </button>
      </form>
      {result && (
        <>
          <h4>
            {result.rule} · {result.split}
          </h4>
          <p>
            {result.report.symbols} eligible symbols ·{" "}
            {result.report.excludedWindows} windows excluded for gaps, alignment
            or invalid bars. Costs {result.cost} bps · stress {result.stress}{" "}
            bps.
          </p>
          <p>
            {result.report.direction < 0
              ? "For this downside rule, a decline supports the warning. The directional score reverses the return’s sign for comparison."
              : "For this rule, measure the opening price on the next session through the fifth close."}{" "}
            Baseline is equal-weight eligible stocks on matching dates. The
            result is an event study.
          </p>
          {[
            ["Earlier", result.report.earlier],
            ["Later", result.report.later],
          ].map(([name, metrics]) => {
            const r = metrics as typeof result.report.later;
            return (
              <div key={String(name)} className="dispatch">
                <strong>
                  {String(name)} · {r.dates} dates · {r.n} matches
                </strong>
                <p>
                  Mean {pct(r.mean)} · matched-date baseline {pct(r.baseline)} ·
                  at higher costs {pct(r.stressed)} · worst date {pct(r.worst)}{" "}
                  · positive dates {pct(r.positive)}
                </p>
              </div>
            );
          })}
          <small>
            The current universe omits delistings and can introduce selection
            bias. Treat small samples, corporate-action uncertainty and a split
            chosen after inspection as exploratory. This result cannot grant
            approval for a trading method.
          </small>
        </>
      )}
    </details>
  );
}
