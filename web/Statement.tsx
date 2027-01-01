import React, { useState } from "react";
import { istDay } from "./Journal";
const fields = [
  "Revenue",
  "Operating profit",
  "Net profit",
  "Cash from operations",
  "Gross debt",
  "Interest cost",
  "Shares outstanding",
];
const fmt = (n: number) =>
  n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function Statement() {
  const [result, set] = useState<string[]>([]);
  return (
    <details>
      <summary>Compare two company disclosures</summary>
      <p>
        For non-financial companies. Enter comparable periods of equal length
        from the same reporting basis. Use the same currency and scale, positive
        expenses and split-adjusted share counts. Leave unknowns blank. This
        worksheet stays in the tab.
      </p>
      <form
        onChange={() => set([])}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            num = (k: string) => {
              const x = String(f.get(k) ?? "").trim();
              return x && Number.isFinite(+x) ? +x : null;
            };
          if (String(f.get("old")) >= String(f.get("new"))) {
            set(["Check publication order."]);
            return;
          }
          const lines = [
            String(f.get("filing")) +
              " · " +
              String(f.get("old")) +
              " → " +
              String(f.get("new")) +
              " · owner-entered, unverified",
          ];
          for (const [j, label] of fields.entries()) {
            const a = num("a" + j),
              b = num("b" + j);
            if (a != null && b != null)
              lines.push(
                label +
                  " · " +
                  fmt(a) +
                  " → " +
                  fmt(b) +
                  (a > 0
                    ? " · " + fmt((b / a - 1) * 100) + "%"
                    : " · change " + fmt(b - a)),
              );
          }
          for (const [j, k, label, m, suffix] of [
            [1, 0, "Operating margin", 100, "%"],
            [3, 2, "Cash conversion", 1, "×"],
            [1, 5, "Interest cover", 1, "×"],
            [4, 0, "Debt / period revenue", 1, "×"],
          ] as const) {
            const pair = ["a", "b"].map((p) => {
              const a = num(p + j),
                b = num(p + k);
              return a != null && b != null && b > 0 ? (a / b) * m : null;
            });
            if (pair.every((x) => x != null))
              lines.push(
                label +
                  " · " +
                  fmt(pair[0]!) +
                  suffix +
                  " → " +
                  fmt(pair[1]!) +
                  suffix,
              );
          }
          const expected = num("estimate"),
            actual = num("b0"),
            when = String(f.get("poll"));
          if (
            expected != null &&
            actual != null &&
            expected > 0 &&
            when &&
            when < String(f.get("new")) &&
            String(f.get("reference")).trim()
          )
            lines.push(
              "Revenue versus dated estimate · " +
                fmt(100 * (actual / expected - 1)) +
                "% · " +
                f.get("reference") +
                " · " +
                when,
            );
          else if (expected != null)
            lines.push(
              "Comparison withheld. Supply revenue, a positive estimate, its source and a date before publication.",
            );
          if (lines.length === 1) lines.push("No comparable values supplied.");
          set(lines);
        }}
      >
        <label>
          Issuer, period and filing references
          <input name="filing" required maxLength={350} />
        </label>
        <div className="pair">
          {["Earlier", "Later"].map((period, i) => (
            <div key={period}>
              <label>
                {period} publication date
                <input
                  type="date"
                  name={i ? "new" : "old"}
                  required
                  max={istDay()}
                />
              </label>
              {fields.map((x, j) => (
                <label key={x}>
                  {x}
                  <input
                    name={(i ? "b" : "a") + j}
                    type="number"
                    step="any"
                    min={[0, 4, 5, 6].includes(j) ? 0 : undefined}
                  />
                </label>
              ))}
            </div>
          ))}
        </div>
        <label>
          Optional revenue estimate
          <input name="estimate" type="number" step="any" />
        </label>
        <div className="pair">
          <label>
            Estimate source
            <input name="reference" maxLength={160} />
          </label>
          <label>
            Estimate publication
            <input type="date" name="poll" max={istDay()} />
          </label>
        </div>
        <button>Compare filings</button>
      </form>
      <div aria-live="polite">
        {result.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      {result.length > 1 && (
        <p>
          Check working capital, one-off gains, debt maturities and changes in
          consolidation. Ratios with missing or non-positive denominators are
          omitted. Verify the source and record contrary evidence in Notebook.
        </p>
      )}
    </details>
  );
}
