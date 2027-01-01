import React from "react";
import { window31, type Book } from "./portfolio";
export function Experiment({
  book,
  save,
  busy,
  stable,
  paid,
}: {
  book: Book;
  save: (b: Book, msg: string) => Promise<boolean>;
  busy: boolean;
  stable: boolean;
  paid: boolean;
}) {
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Kolkata",
  });
  const entries = book.trials ?? [],
    activation = entries.find((x) => x.result === "Activated"),
    start = activation?.start;
  const span = start && window31(start, today);
  const log = entries.filter(
    (x) => x.start === start && x.result !== "Activated",
  );
  const unique = log.filter(
    (x, i) => log.findIndex((y) => y.day === x.day) === i,
  );
  const inWindow = span && span.index >= 1 && span.index <= 31;
  return (
    <details>
      <summary>31-day Kite experiment</summary>
      <p>
        Use one browser for this record and back it up. The window follows the
        subscription date you enter in India time. Check the exact expiry in
        Kite Billing.
      </p>
      <p>
        {stable
          ? "Independent journal key enabled."
          : "Journal key still linked to the broker."}{" "}
        {paid
          ? "Paid data switch on. Verify chart values before relying on them."
          : "Paid data switch off."}
      </p>
      <p>
        Days 1–3 · reconcile prices, time, volume and missing symbols. Days 4–24
        · log research before outcomes, including uneventful sessions. Days
        25–31 · review misses, saved time and cost. No trade quota.
      </p>
      {start && span ? (
        <>
          <h4>
            {inWindow
              ? "Day " + span.index + " of 31"
              : "Outside the review window"}{" "}
            · {start} to {span.end}
          </h4>
          <p>
            Starting watchlist · {activation?.symbols.join(", ") || "Empty"}
          </p>
          <p>
            {unique.length} days logged ·{" "}
            {unique.filter((x) => x.result === "Added information").length} with
            added information ·{" "}
            {unique.filter((x) => x.result === "Data issue").length} with data
            issues · {unique.reduce((s, x) => s + x.minutes, 0)} net minutes
            saved. Latest entry per day counts. Earlier records remain below.
          </p>
        </>
      ) : (
        <p>
          Prepare the watchlist before activation. No experiment has started.
        </p>
      )}
      {(!start || inWindow) && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form),
              first = start ?? String(f.get("start"));
            if (
              !first ||
              first > today ||
              window31(first, today).index > 31 ||
              (!start && (!paid || !stable))
            )
              return;
            const item = {
              id: crypto.randomUUID(),
              start: first,
              created: new Date().toISOString(),
              day: today,
              result: start ? String(f.get("result")) : "Activated",
              minutes: Number(f.get("minutes") ?? 0),
              reason: String(f.get("reason") ?? "").trim(),
              symbols: book.watch ?? [],
            };
            if (
              await save(
                { ...book, trials: [item, ...entries] },
                "Experiment record saved.",
              )
            )
              form.reset();
          }}
        >
          {start ? (
            <>
              <label>
                Today’s finding
                <select name="result">
                  <option>Added information</option>
                  <option>No advantage</option>
                  <option>Data issue</option>
                  <option>No review needed</option>
                </select>
              </label>
              <label>
                Net minutes saved versus normal routine · negative for time lost
                <input
                  name="minutes"
                  type="number"
                  min="-1440"
                  max="1440"
                  required
                />
              </label>
              <label>
                What changed versus using Kite alone? Include missed alerts or
                contrary evidence.
                <textarea name="reason" required maxLength={1600} />
              </label>
            </>
          ) : (
            <label>
              Actual subscription start
              <input
                name="start"
                type="date"
                min={new Date(Date.parse(today) - 30 * 86400000)
                  .toISOString()
                  .slice(0, 10)}
                max={today}
                required
                disabled={!paid || !stable}
              />
            </label>
          )}
          <button disabled={busy || (!start && (!stable || !paid))}>
            {start ? "Append daily review" : "Record activation date"}
          </button>
        </form>
      )}
      {log.map((x) => (
        <p key={x.id}>
          {x.day} · {x.result} · {x.reason}
        </p>
      ))}
    </details>
  );
}
