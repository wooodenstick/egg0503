import React, { useState } from "react";
import { calendar } from "./calendar";
import type { Book, Investigation } from "./portfolio";
import { Experiment } from "./Experiment";
import { backup, recover, merged } from "./privateBook";

export const istDay = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
function count(b: Book) {
  return [
    b.notes.length + " decisions",
    b.reviews.length + " reviews",
    (b.chats?.length ?? 0) + " messages",
    (b.research?.length ?? 0) + " notes",
    (b.investigations?.length ?? 0) + " cases",
    (b.watch?.length ?? 0) + " watched",
    (b.trials?.length ?? 0) + " experiment records",
    (b.editions?.length ?? 0) + " market editions",
    (b.candidateDecisions?.length ?? 0) + " candidate records",
    (b.editionReviews?.length ?? 0) + " outcome reviews",
    (b.filings?.length ?? 0) + " company filings",
  ].join(" · ");
}
type Props = {
  book: Book;
  busy: boolean;
  stable: boolean;
  save: (b: Book, message: string) => Promise<boolean>;
};
function Recovery({ book, save, busy, stable }: Props) {
  const [status, say] = useState(""),
    [pending, set] = useState(false),
    [candidate, preview] = useState<Book>();
  React.useEffect(() => {
    say("");
    preview(undefined);
  }, [book]);
  async function run(f: HTMLFormElement, mode: string) {
    set(true);
    say("");
    preview(undefined);
    try {
      const data = new FormData(f),
        pass = String(data.get("pass"));
      if (mode === "export") {
        if (pass !== data.get("confirm")) throw Error();
        const text = await backup(book, pass);
        if (JSON.stringify(await recover(text, pass)) !== JSON.stringify(book))
          throw Error();
        const link = document.createElement("a"),
          url = URL.createObjectURL(
            new Blob([text], { type: "application/octet-stream" }),
          );
        link.href = url;
        link.download = "golden-egg-" + istDay() + ".egg";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        say(
          "Encrypted file prepared. Open the downloaded file below to check it before changing keys.",
        );
      } else {
        const file = data.get("file") as File;
        if (!file.size || file.size > 16000000) throw Error();
        const restored = await recover(await file.text(), pass);
        const same = JSON.stringify(restored) === JSON.stringify(book);
        if (!same) preview(restored);
        say(
          same
            ? "Verified. This file matches the open journal."
            : "File verified · " + count(restored) + ". Review before merging.",
        );
      }
      f.reset();
    } catch {
      say("Check your file and passphrase. Nothing was changed.");
    } finally {
      set(false);
    }
  }
  return (
    <section className="recovery">
      <h3>Journal recovery</h3>
      <p>{count(book)}</p>
      <p>
        {stable
          ? "Independent journal key enabled."
          : "This browser still uses your Kite app secret."}{" "}
        Keep an encrypted copy for every device before changing credentials.
        Store the passphrase separately. It cannot be reset.
      </p>
      <div className="pair">
        {["export", "verify"].map((mode) => (
          <form
            key={mode}
            onSubmit={(e) => {
              e.preventDefault();
              void run(e.currentTarget, mode);
            }}
          >
            <h4>
              {mode === "export"
                ? "01 / Save a copy"
                : "02 / Verify or restore"}
            </h4>
            {mode === "verify" && (
              <label>
                Encrypted file
                <input required type="file" name="file" accept=".egg" />
              </label>
            )}
            <label>
              Passphrase · 16 characters minimum
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={16}
                name="pass"
              />
            </label>
            {mode === "export" && (
              <label>
                Repeat passphrase
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  name="confirm"
                />
              </label>
            )}
            <button disabled={busy || pending}>
              {mode === "export"
                ? "Download encrypted journal"
                : "Check recovery file"}
            </button>
          </form>
        ))}
      </div>
      <p role="status">{status}</p>
      {candidate && (
        <>
          <p>
            Merging keeps existing entries, adds missing records and restores
            watched symbols. Conflicting versions stop the merge.
          </p>
          <button
            disabled={busy || pending}
            onClick={async () => {
              try {
                if (
                  await save(
                    merged(book, candidate),
                    "Recovery merged. Verify the counts above.",
                  )
                ) {
                  preview(undefined);
                  say("Merged into this browser.");
                }
              } catch {
                say("Conflicting records. Nothing changed.");
              }
            }}
          >
            Merge verified entries
          </button>{" "}
          <button
            onClick={() => {
              preview(undefined);
              say("");
            }}
          >
            Cancel
          </button>
        </>
      )}
    </section>
  );
}
export function Journal(props: Props & { paid: boolean }) {
  const { book, busy, save } = props;
  const [previous, revise] = useState<Investigation>(),
    [warning, warn] = useState("");
  const records = book.investigations ?? [],
    open = records.filter((x) => !records.some((y) => y.supersedes === x.id)),
    watch = book.watch ?? [];
  const today = istDay();
  const reviews = book.notes.filter(
    (x, i) =>
      book.notes.findIndex((y) => x.security === y.security) === i &&
      x.due >= today,
  );
  const dates = [
    ...open.filter(
      (x) => ["Investigate", "Unresolved"].includes(x.action) && x.due >= today,
    ),
    ...reviews,
  ].map((x) => [x.due, "Private research review", x.id]);
  const week = (x: { created: string }) =>
    Date.now() - Date.parse(x.created) < 7 * 86400000;
  return (
    <section className="folio">
      <small>Private notes / On this browser</small>
      <h2>The notebook</h2>
      <div className="endnote">
        <b>
          {Object.values(book).some((x) => Array.isArray(x) && x.length)
            ? "Saved records found on this browser. Verify a current recovery file before switching keys."
            : "No saved records on this browser. No backup needed here."}
        </b>
        <p>{count(book)}</p>
        <small>
          {props.stable
            ? "Independent journal key enabled."
            : "Still using the original Kite key."}{" "}
          Check each browser and device separately.
        </small>
      </div>
      <p>
        {
          open.filter((x) => x.due <= today && x.action === "Investigate")
            .length
        }{" "}
        investigations due · {open.filter((x) => x.action === "Pass").length}{" "}
        passes · {records.length - open.length} revisions
      </p>
      <details>
        <summary>Backup & recovery</summary>
        <Recovery {...props} />
      </details>
      <Experiment {...props} />
      <details>
        <summary>Seven-day review and reminders</summary>
        <p>
          {book.notes.filter(week).length} decision entries ·{" "}
          {book.reviews.filter(week).length} evaluations ·{" "}
          {records.filter(week).length} investigation entries, including
          revisions.
        </p>
        {book.reviews.filter(week).map((r) => (
          <p key={r.id}>
            {book.notes.find((x) => x.id === r.entry)?.symbol} · {r.result} /{" "}
            {r.process} · {r.lesson}
          </p>
        ))}
        <p>
          Review outcomes separately from process. Entries are self-assessments.
          No method is active or promoted by a favourable result.
        </p>
        {dates.length ? (
          <button onClick={() => calendar(dates)}>
            Download {dates.length} review dates · ICS ↓
          </button>
        ) : (
          <p>No upcoming dates recorded.</p>
        )}
        <small>
          Exports all-day reminders without symbols or notes. Recheck dates
          after any revision.
        </small>
      </details>
      <h3>Watchlist</h3>
      <form
        className="lineform"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget,
            symbol = String(new FormData(f).get("watch")).toUpperCase().trim();
          if (!/^[A-Z0-9&.-]{1,30}$/.test(symbol)) {
            warn("Enter a ticker without spaces.");
            return;
          }
          if (
            await save(
              { ...book, watch: [...new Set([...watch, symbol])] },
              "Watchlist saved.",
            )
          ) {
            f.reset();
            warn("");
          }
        }}
      >
        <label>
          Symbol
          <input name="watch" required maxLength={30} />
        </label>
        <button disabled={busy}>Watch symbol</button>
      </form>
      <p>
        {watch.map((t) => (
          <button
            key={t}
            disabled={busy}
            aria-label={"Remove " + t}
            onClick={() =>
              save(
                { ...book, watch: watch.filter((x) => x !== t) },
                "Watchlist saved.",
              )
            }
          >
            {t} ×
          </button>
        ))}
      </p>
      <p>
        Symbols stay on this device. A watch is a research prompt. It does not
        start a background monitor.
      </p>
      <h3>
        {previous ? "Reassess " + previous.symbol : "Open an investigation"}
      </h3>
      <p>
        Record what you knew at the time. Later evidence creates a linked entry.
        Your observations remain unverified.
      </p>
      <form
        key={previous?.id ?? "new"}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget,
            data = new FormData(f),
            v = (n: string) => String(data.get(n) ?? "").trim();
          if (
            !/^[A-Z0-9&.-]{1,30}$/.test(v("symbol").toUpperCase()) ||
            [
              "source",
              "event",
              "observed",
              "hypothesis",
              "against",
              "reject",
            ].some((n) => !v(n))
          ) {
            warn("Complete the evidence and ticker fields.");
            return;
          }
          const record: Investigation = {
            id: crypto.randomUUID(),
            created: new Date().toISOString(),
            symbol: v("symbol").toUpperCase(),
            source: v("source"),
            event: v("event"),
            observed: v("observed"),
            hypothesis: v("hypothesis"),
            against: v("against"),
            reject: v("reject"),
            due: v("due"),
            action: v("action"),
            supersedes: previous?.id,
          };
          if (
            await save(
              { ...book, investigations: [record, ...records] },
              "Evidence saved.",
            )
          ) {
            f.reset();
            revise(undefined);
            warn("");
          }
        }}
      >
        <div className="pair">
          <label>
            Symbol
            <input
              name="symbol"
              defaultValue={previous?.symbol}
              readOnly={!!previous}
              maxLength={30}
              required
            />
          </label>
          <label>
            Publication date
            <input name="event" type="date" required max={today} />
          </label>
          <label>
            Source and reference
            <input name="source" required maxLength={400} />
          </label>
          <label>
            Review by
            <input name="due" type="date" min={today} required />
          </label>
          {[
            ["observed", previous ? "What changed?" : "What was disclosed?"],
            ["hypothesis", "Why might it matter?"],
            ["against", "Strongest opposing explanation"],
            ["reject", "What would disprove this?"],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <textarea name={k} maxLength={1600} required />
            </label>
          ))}
        </div>
        <label>
          Owner assessment
          <select name="action">
            {["Investigate", "Pass", "Supported", "Rejected", "Unresolved"].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
        <button disabled={busy}>Append to notebook</button>
        {previous && (
          <button type="button" onClick={() => revise(undefined)}>
            Cancel revision
          </button>
        )}
      </form>
      <p role="alert">{warning}</p>
      {records.map((x) => (
        <details key={x.id}>
          <summary>
            {x.symbol} · {x.action} · {x.due}{" "}
            {open.includes(x) ? "" : "· prior version"}
          </summary>
          <p>
            {x.created} · {x.source} · published {x.event}
          </p>
          <p>{x.observed}</p>
          <p>Case · {x.hypothesis}</p>
          <p>Objection · {x.against}</p>
          <p>Reject if · {x.reject}</p>
          {x.supersedes && (
            <small>
              Revises the entry from{" "}
              {records.find((y) => y.id === x.supersedes)?.created}
            </small>
          )}
          {open.includes(x) && (
            <button
              onClick={() => {
                revise(x);
                document
                  .querySelector('[name="observed"]')
                  ?.scrollIntoView({ block: "center" });
              }}
            >
              Reassess this case
            </button>
          )}
        </details>
      ))}
    </section>
  );
}
