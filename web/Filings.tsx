import React, { useState } from "react";
import type { Book } from "./portfolio";
import { india } from "./discoveryMetrics";

export type Filing = {
  id: string;
  created: string;
  symbol: string;
  kind: string;
  published: string;
  url: string;
  fact: string;
  uncertainty: string;
  expected?: number;
  actual?: number;
  unit?: string;
  expectationDate?: string;
  expectationUrl?: string;
};
const official = [
  [
    "Company announcements",
    "https://www.nseindia.com/companies-listing/corporate-filings-announcements",
  ],
  [
    "Financial results",
    "https://www.nseindia.com/companies-listing/corporate-filings-financial-results",
  ],
  [
    "Corporate actions",
    "https://www.nseindia.com/companies-listing/corporate-filings-actions",
  ],
  [
    "Shareholding patterns",
    "https://www.nseindia.com/companies-listing/corporate-filings-shareholding-pattern",
  ],
];
function link(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export function Filings({
  symbol,
  book,
  save,
  busy,
}: {
  symbol: string;
  book: Book;
  save: (next: Book, msg: string) => Promise<boolean>;
  busy: boolean;
}) {
  const [status, setStatus] = useState("");
  const items = book.filings ?? [];
  return (
    <details>
      <summary>Company filings · {symbol}</summary>
      <p>
        Search for {symbol} on the exchange, then record the original document
        URL and the exact publication date. Confirm the document applies to this
        issuer and share class.
      </p>
      <p>
        {official.map(([title, url], i) => (
          <React.Fragment key={url}>
            {i > 0 && " · "}
            <a href={url} target="_blank" rel="noreferrer">
              {title} ↗
            </a>
          </React.Fragment>
        ))}
      </p>
      <form
        key={symbol}
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form),
            read = (k: string) => String(f.get(k) ?? "").trim();
          const url = link(read("url")),
            published = read("published"),
            fact = read("fact"),
            uncertainty = read("uncertainty");
          if (
            !url ||
            !published ||
            published > india() ||
            !fact ||
            !uncertainty
          ) {
            setStatus(
              "Enter an HTTPS document link, its publication date, a fact and the remaining uncertainty.",
            );
            return;
          }
          const optional = [
            "actual",
            "expected",
            "unit",
            "expectationDate",
            "expectationUrl",
          ];
          const hasExpectation = optional.some((k) => read(k) !== "");
          const actual = Number(read("actual")),
            expected = Number(read("expected")),
            unit = read("unit"),
            expectationDate = read("expectationDate"),
            expectationUrl = link(read("expectationUrl"));
          if (
            hasExpectation &&
            (optional.some((k) => !read(k)) ||
              !Number.isFinite(actual) ||
              !Number.isFinite(expected) ||
              !expectationUrl ||
              expectationDate >= published)
          ) {
            setStatus(
              "For a surprise comparison, cite a dated expectation from before the filing and enter both values in the same units.",
            );
            return;
          }
          const item: Filing = {
            id: crypto.randomUUID(),
            created: new Date().toISOString(),
            symbol,
            kind: read("kind"),
            published,
            url,
            fact,
            uncertainty,
            ...(hasExpectation
              ? {
                  actual,
                  expected,
                  unit,
                  expectationDate,
                  expectationUrl: expectationUrl!,
                }
              : {}),
          };
          const ok = await save(
            { ...book, filings: [item, ...items] },
            "Filing reference saved.",
          );
          setStatus(
            ok
              ? "Filing saved to the encrypted journal."
              : "Save failed. Refresh the journal before retrying.",
          );
          if (ok) form.reset();
        }}
      >
        <div className="pair">
          <label>
            Type
            <select name="kind">
              {[
                "Earnings",
                "Corporate action",
                "Ownership or pledge",
                "Material announcement",
                "Regulatory disclosure",
                "Other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Publication date
            <input type="date" name="published" required max={india()} />
          </label>
          <label>
            Original document URL
            <input name="url" type="url" maxLength={1200} required />
          </label>
          <label>
            What does it establish?
            <textarea name="fact" maxLength={1600} required />
          </label>
          <label>
            What remains uncertain?
            <textarea name="uncertainty" maxLength={1200} required />
          </label>
        </div>
        <details>
          <summary>Add an expectations comparison</summary>
          <p>
            Optional. Use the same period, accounting basis and units for both
            values. Cite a source available before the announcement.
          </p>
          <div className="pair">
            <label>
              Expected value
              <input name="expected" type="number" step="any" />
            </label>
            <label>
              Reported value
              <input name="actual" type="number" step="any" />
            </label>
            <label>
              Unit and metric
              <input name="unit" maxLength={100} />
            </label>
            <label>
              Expectation published
              <input name="expectationDate" type="date" max={india()} />
            </label>
            <label>
              Expectation source URL
              <input name="expectationUrl" type="url" maxLength={1200} />
            </label>
          </div>
        </details>
        <button disabled={busy}>Save filing reference</button>
      </form>
      <p role="status">{status}</p>
      {items
        .filter((x) => x.symbol === symbol)
        .map((x) => (
          <div key={x.id} className="dispatch">
            <strong>
              {x.kind} · {x.published}
            </strong>
            {link(x.url) && (
              <p>
                <a href={x.url} target="_blank" rel="noreferrer">
                  Original document ↗
                </a>{" "}
                · Owner recorded
              </p>
            )}
            <p>{x.fact}</p>
            <p>Unresolved · {x.uncertainty}</p>
            {x.actual != null && x.expected != null && (
              <p>
                {x.unit} · {x.actual} actual versus {x.expected} expected ·
                difference {(x.actual - x.expected).toLocaleString("en-IN")} ·{" "}
                {x.expectationUrl && link(x.expectationUrl) && (
                  <a href={x.expectationUrl} target="_blank" rel="noreferrer">
                    Expectation · {x.expectationDate} ↗
                  </a>
                )}
              </p>
            )}
          </div>
        ))}
    </details>
  );
}
