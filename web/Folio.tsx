import React, { useState } from "react";
import { cash, pc, type Lab, type Row, type Entry } from "./main";
type Act = (a: string, p: object) => void;
type Props = { l: Lab; r: Row };
type Live = Props & { act: Act; busy: boolean };
const fee = (v: number) => 1000 + Math.ceil((v * 18) / 10000);
const net = (r: Row, q: number, x: number) =>
  q * (x - r.p) - fee(q * x) - fee(q * r.p);
const ratio = (r: Row) =>
  r.stressLoss ? (r.gain / r.stressLoss).toFixed(2) + "×" : "—";
function Mark({ text, notes }: { text: string; notes: Entry[] }) {
  const quotes = notes.map((x) => x.quote || "").filter(Boolean);
  const cuts = quotes.flatMap((q) =>
    text.includes(q) ? [text.indexOf(q), text.indexOf(q) + q.length] : [],
  );
  const points = [...new Set([0, ...cuts, text.length])].sort((a, b) => a - b);
  return (
    <>
      {points
        .slice(1)
        .map((end, i) =>
          quotes.some(
            (q) =>
              text.includes(q) &&
              text.indexOf(q) <= points[i] &&
              text.indexOf(q) + q.length >= end,
          ) ? (
            <mark key={i}>{text.slice(points[i], end)}</mark>
          ) : (
            text.slice(points[i], end)
          ),
        )}
    </>
  );
}
export function Feature({
  r,
  l,
  act,
  busy,
  archived,
}: Live & { archived: boolean }) {
  const [quote, pick] = useState(""),
    [note, edit] = useState("");
  const notes = archived
    ? []
    : l.events.filter((e) => e.decision === r.id && e.type === "Highlight");
  const bars = r.bars || [],
    trend = bars.length ? pc((r.p / bars.at(-16)![3] - 1) * 100) : "";
  const rival = l.methods.find((m) => r.signals?.includes(m.key));
  const label =
    r.age > 5
      ? "The missing catalyst"
      : r.excess > 0
        ? "The case for a second look"
        : "What the price leaves out";
  React.useEffect(() => {
    if (quote)
      document
        .querySelector(".annotation")
        ?.scrollIntoView({ block: "nearest" });
  }, [quote]);
  const paragraphs = [
    r.thesis +
      " " +
      (r.age > 5
        ? "The last report is too old to explain the move. Its cause remains unknown."
        : "The timing fits several explanations. A move across the sector could produce a similar result without a change in the business."),
    r.event +
      ". " +
      (r.kind === "Equity"
        ? "Reported sales growth of " +
          pc(r.sales) +
          " sits alongside an operating margin of " +
          pc(r.margin) +
          ". " +
          (r.sales < 0 || r.margin < 0
            ? "Weak fundamentals cut the available stress budget in half. Price strength cannot repair weak economics."
            : "Those figures describe the last report. They cannot tell us whether demand will persist.")
        : "The fund combines several exposures. Its constituents may overlap with individual holdings."),
    "The sector returned " +
      pc(r.sectorReturn) +
      " over five sessions. " +
      (trend
        ? "Over fifteen sessions the instrument returned " + trend + ". "
        : "") +
      "Volume was " +
      r.volume +
      "× its ten-session average. " +
      (r.volume < 1
        ? "Participation is below average, which weakens a momentum interpretation."
        : "A burst of trading could be a short-lived response to the news."),
    r.against +
      " " +
      (rival?.challenge || "No active research method confirms this move.") +
      " " +
      (r.q
        ? "The paper case rests on " +
          r.paths.join(", ") +
          ". Several tests reuse the same prices. They qualify a controlled experiment, without establishing a reliable advantage."
        : "The evidence or risk checks rule out a new entry. " +
          r.issues.join(". ")),
  ];
  return (
    <section className="feature">
      <span className="eyebrow">
        {r.sector} · {r.symbol} · Fictional research
      </span>
      <h1>{r.name}</h1>
      <h2>{label}</h2>
      <div className="folioGrid">
        <div
          onPointerUp={() => {
            const q = window.getSelection()?.toString().trim();
            if (q && q.length <= 600 && paragraphs.some((t) => t.includes(q)))
              pick(q);
          }}
        >
          {paragraphs.map((s, i) => (
            <section key={i}>
              <h3>
                {
                  [
                    "What changed",
                    "Inside the business",
                    "Reading the tape",
                    "The strongest objection",
                  ][i]
                }
              </h3>
              <p>
                <Mark text={s} notes={notes} />
                <sup>
                  <a href={"#ref" + i}> [{i + 1}]</a>
                </sup>
              </p>
              {!archived && (
                <button className="marginal" onClick={() => pick(s)}>
                  Annotate passage
                </button>
              )}
            </section>
          ))}
        </div>
        <aside>
          <h3>In the margin</h3>
          <p>{r.verdict}</p>
          <small>Simulated close · {r.savedDate || l.dates[r.asof]}</small>
          <p>
            {r.age} sessions since the last event. {r.reportAge} since results.
          </p>
          <p>
            Five-session excess return measures the difference against nine
            equal-weight stocks.
          </p>
          {notes.map((e, i) => (
            <blockquote key={i}>
              “{e.quote}”<p>{e.note}</p>
            </blockquote>
          ))}
        </aside>
      </div>
      {!archived && quote && (
        <div className="annotation">
          <b>Highlight</b>
          <p>“{quote}”</p>
          <label>
            Personal annotation
            <input
              value={note}
              maxLength={600}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <div className="actions">
            <button
              disabled={busy || !note.trim()}
              onClick={() => {
                act("highlight", { symbol: r.symbol, note, quote });
                pick("");
                edit("");
              }}
            >
              Save highlight
            </button>
            <button onClick={() => pick("")}>Cancel</button>
          </div>
        </div>
      )}
      <details open>
        <summary>Sources and freshness</summary>
        {[
          "Close series · " +
            r.id +
            " · five sessions versus the equal-weight basket",
          "Mock company release · " + r.symbol + " · " + r.eventDate,
          "Simulated daily bars · ten-session volume mean " +
            r.liquidity.toLocaleString("en-IN") +
            " units",
          "Research rules · " +
            (r.paths.join(", ") || "No match") +
            " · " +
            r.mode,
        ].map((s, i) => (
          <p id={"ref" + i} key={i}>
            [{i + 1}] {s}
          </p>
        ))}
      </details>
    </section>
  );
}

export function Comparison({
  l,
  r,
  open,
}: {
  l: Lab;
  r?: Row;
  open?: (r: Row) => void;
}) {
  const [a, A] = useState(l.rows[0].symbol),
    [b, B] = useState(
      l.rows.find((x) => x.symbol !== (r?.symbol || a) && x.q)?.symbol ||
        l.rows.find((x) => x.symbol !== (r?.symbol || a))!.symbol,
    );
  const first = r || l.rows.find((x) => x.symbol === a)!;
  const second =
    l.rows.find((x) => x.symbol === b && x.symbol !== first.symbol) ||
    l.rows.find((x) => x !== first)!;
  const select = (
    row: Row,
    set: (x: string) => void,
    exclude: string,
    label: string,
  ) => (
    <select
      aria-label={label}
      value={row.symbol}
      onChange={(e) => set(e.target.value)}
    >
      {l.rows
        .filter((x) => x.symbol !== exclude)
        .map((x) => (
          <option key={x.symbol} value={x.symbol}>
            {x.name}
          </option>
        ))}
    </select>
  );
  const fields = (x: Row) => [
    x.verdict,
    pc(x.r),
    pc(x.sectorReturn),
    x.volume + "×",
    x.q ? cash(x.debit) : "—",
    x.q ? cash(x.gain) : "—",
    x.q ? cash(x.stressLoss) : "—",
    ratio(x),
    x.q ? cash(x.fees) : "—",
    x.issues[0] || x.against,
  ];
  const left = fields(first),
    right = fields(second);
  return (
    <details className="comparison" open={!!r}>
      <summary>Compare opportunities</summary>
      <div className="versus">
        <span>At the close</span>
        {r ? (
          <b>{r.name}</b>
        ) : (
          select(first, A, second.symbol, "First opportunity")
        )}
        {select(second, B, first.symbol, "Alternative opportunity")}
        {[
          "Status",
          "Five sessions",
          "Sector",
          "Volume vs mean",
          "Capital",
          "Net at target",
          "Stress loss",
          "Target / stress",
          "Fees at target",
          "Objection",
        ].map((k, i) => (
          <React.Fragment key={k}>
            <span>{k}</span>
            <span>{left[i]}</span>
            <span>{right[i]}</span>
          </React.Fragment>
        ))}
        {open && (
          <>
            <span>Research</span>
            {[first, second].map((x) => (
              <button className="link" key={x.symbol} onClick={() => open(x)}>
                Read {x.symbol} →
              </button>
            ))}
          </>
        )}
      </div>
      <p>
        {first.q && second.q
          ? "At maximum paper size, " +
            (first.gain / first.stressLoss > second.gain / second.stressLoss
              ? first.name
              : second.name) +
            " has the higher target-to-stress ratio. Neither target has a known probability."
          : "Only eligible plans compete for capital."}{" "}
        Cash remains available without round-trip costs. The comparison sizes
        each plan independently.
      </p>
    </details>
  );
}

export function Decision({
  l,
  r,
  act,
  busy,
  message,
}: Live & { message: string }) {
  const last = l.events.at(-1);
  const accepted =
    last?.type === "Accept" &&
    last.decision === r.id &&
    last.acceptedAt === l.revision;
  const [qty, N] = useState(accepted ? last!.q : r.q),
    [note, T] = useState("");
  const valid = Number.isInteger(qty) && qty > 0 && qty <= r.q;
  const required = r.p * qty + fee(r.p * qty);
  const reason = note.trim();
  return (
    <article id="decision" className="decision">
      <span className="eyebrow">Decision document · {r.id}</span>
      <h2>Does this deserve capital?</h2>
      <p>
        {r.q
          ? "The close meets " +
            r.paths.join(", ") +
            ". The plan is valid only at this simulated close while the checks still pass."
          : "No new allocation. " + r.issues.join(". ")}
      </p>
      <p>
        Walk away if the report is withdrawn or the supporting signals fail. The
        price stop is {cash(r.stop)}. The thesis expires after five sessions on{" "}
        {r.expires}. Gaps can exceed the stress estimate.
      </p>
      <Comparison l={l} r={r} />
      {r.q > 0 && (
        <label>
          Paper quantity · maximum {r.q}
          <input
            type="number"
            min={1}
            max={r.q}
            value={qty || ""}
            onChange={(e) => N(Number(e.target.value))}
          />
        </label>
      )}
      {valid && (
        <>
          <p>
            {cash(required)} committed at {cash(r.p)} per unit. Cash remaining{" "}
            {cash(l.book.cash - required)}. This represents{" "}
            {(((100 * qty) / l.book.curve.at(-1)!) * r.p).toFixed(2)}% of
            portfolio equity and {((qty / r.liquidity) * 100).toFixed(3)}% of
            average volume.
          </p>
          <div className="versus">
            <b>Scenario</b>
            <b>Exit price</b>
            <b>Net result</b>
            {[r.target, r.p, r.stop, r.stress].map((x, i) => (
              <React.Fragment key={i}>
                <span>
                  {
                    [
                      "Bull · target",
                      "Base · flat",
                      "Bear · stop",
                      "Gap stress",
                    ][i]
                  }
                </span>
                <span>{cash(x)}</span>
                <span>{cash(net(r, qty, x))}</span>
              </React.Fragment>
            ))}
          </div>
          <p>
            Round-trip costs at target{" "}
            {cash(fee(qty * r.p) + fee(qty * r.target))}. Combined portfolio
            stress {cash(l.book.risk - net(r, qty, r.stress))} against{" "}
            {cash(l.limits.aggregate * 100)}. No probability is assigned to any
            scenario.
          </p>
        </>
      )}
      {accepted && (
        <section className="agreed">
          <h3>Accepted for paper review</h3>
          <p>{last!.note}</p>
          <p>
            {last!.q} units at {cash(r.p)}. No position has been opened.
          </p>
          <button
            className="link"
            disabled={busy || !valid || qty !== last!.q}
            onClick={() => act("open", { symbol: r.symbol, q: qty })}
          >
            Open paper position
          </button>
        </section>
      )}
      <label>
        Reasoning · include why this beats the alternative or what evidence is
        missing
        <textarea
          value={note}
          maxLength={600}
          onChange={(e) => T(e.target.value)}
          placeholder="What would change your mind?"
        />
      </label>
      <div className="choices">
        {["Accept plan", "Defer", "Reject", "Investigate further"].map(
          (x, i) => (
            <button
              key={x}
              disabled={busy || !reason || (!i && !valid)}
              onClick={() => {
                act(["accept", "defer", "reject", "investigate"][i], {
                  q: i ? 0 : qty,
                  symbol: r.symbol,
                  note,
                });
              }}
            >
              {x}
            </button>
          ),
        )}
      </div>
      <p>
        Acceptance records a plan only. Any change to the ledger requires a
        fresh decision before a paper fill.
      </p>
      <button
        className="link"
        disabled={busy || !reason}
        onClick={() => act("note", { symbol: r.symbol, note })}
      >
        Save note
      </button>
      {busy ? (
        <p role="status">Checking the simulation…</p>
      ) : (
        message && <p role="status">{message}</p>
      )}
    </article>
  );
}

export function Holding({
  l,
  h,
  act,
  busy,
}: {
  l: Lab;
  h: Entry;
  act: Act;
  busy: boolean;
}) {
  const r = l.rows.find((x) => x.symbol === h.symbol)!,
    old = h.snapshot!;
  const [symbol, S] = useState(l.rows.find((x) => x.q)?.symbol || "");
  const other = l.rows.find((x) => x.symbol === symbol && x.q);
  const left =
    h.q * (h.target - h.mark) - fee(h.target * h.q) + fee(h.mark * h.q);
  const freed = h.mark * h.q - fee(h.mark * h.q);
  const q = other
    ? Math.min(other.q, Math.floor((freed - 1000) / 1.0018 / other.p))
    : 0;
  return (
    <section className="holding">
      <h3>The living thesis</h3>
      <p>
        <b>At entry</b> · {old.thesis} {h.note}
      </p>
      <p>
        <b>Today</b> · {r.thesis} {r.against}
      </p>
      <p>
        {old.signals?.filter((k) => r.signals.includes(k)).length
          ? "Some original signals remain."
          : "Review the thesis. The original signals no longer confirm it."}{" "}
        {r.eventDate !== old.eventDate
          ? "New report · " + r.event
          : "No new report."}{" "}
        Original expiry {old.expires}.
      </p>
      {l.events
        .filter((e) => e.type === "Revise" && e.decision === h.decision)
        .map((e, i) => (
          <p key={i}>
            {l.dates[e.t]} · Stop revised from {cash(e.previous!)} to{" "}
            {cash(e.stop)}. {e.note}
          </p>
        ))}
      <details>
        <summary>Review a tighter stop</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            act("revise", {
              symbol: h.symbol,
              q: Math.round(Number(data.get("stop")) * 100),
              note: String(data.get("evidence")),
            });
          }}
        >
          <p>
            Only after new session evidence. Earlier records, the target,
            deadline and original risk ceiling stay fixed.
          </p>
          <label>
            New stop in rupees
            <input
              type="number"
              step=".01"
              name="stop"
              min={(h.stop + 1) / 100}
              max={(h.mark - 1) / 100}
              required
            />
          </label>
          <label>
            New evidence, counterargument and revised risk
            <input name="evidence" maxLength={600} required />
          </label>
          <button
            disabled={busy || l.mode !== "Normal" || l.t <= (h.revised ?? h.t)}
          >
            Record revision
          </button>
        </form>
      </details>
      <details>
        <summary>Hold, reduce, exit or reallocate?</summary>
        <p>
          Holding to target adds {cash(left)} versus exiting now. A sale
          releases {cash(freed)} after {cash(fee(h.mark * h.q))} of costs.
          Consider reducing exposure if the evidence weakens, or exiting if the
          thesis fails.
        </p>
        {other ? (
          <>
            <label>
              Alternative within existing limits
              <select value={symbol} onChange={(e) => S(e.target.value)}>
                {l.rows
                  .filter((x) => x.q)
                  .map((x) => (
                    <option key={x.symbol} value={x.symbol}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            {q > 0 ? (
              <p>
                {q} units funded by sale proceeds. Net target upside{" "}
                {cash(net(other, q, other.target))}, stress loss{" "}
                {cash(-net(other, q, other.stress))}. Target difference after
                fees {cash(net(other, q, other.target) - left)}. Current holding
                stress {cash(h.risk)}. A better target alone cannot justify
                switching. Recheck evidence, overlapping exposures and risk
                after exit.
              </p>
            ) : (
              <p>Proceeds cannot fund one unit.</p>
            )}
          </>
        ) : (
          <p>No eligible replacement under the current limits.</p>
        )}
      </details>
    </section>
  );
}
