import React, { useEffect, useState } from "react";
import {
  report,
  compare,
  checks,
  type PortfolioSnapshot,
  type Book,
  type Thesis,
  type Review,
} from "./portfolio";
import { readBook, saveBook } from "./privateBook";
import "./private.css";
import { Ask } from "./Ask";
import { Journal } from "./Journal";
import { Discovery } from "./Discovery";

const titles = [
  "Briefing",
  "Risk",
  "Allocation",
  "Thesis",
  "Holdings",
  "Decisions",
  "Ask",
];
const money = (v: number | null | undefined) =>
  v == null
    ? "Unavailable"
    : v.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      });
const pct = (n: number | null) =>
  n == null ? "—" : (100 * n).toFixed(1) + "%";
const paise = (n: number | null) => money(n == null ? null : n / 100);
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
const date = (v: string) =>
  new Date(v).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="pf-facts">
      {items.map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function promptField(name: string, label: string, initial = "") {
  return (
    <label>
      {label}
      <textarea
        name={name}
        required
        maxLength={1200}
        defaultValue={initial}
        rows={3}
      />
    </label>
  );
}
type Report = ReturnType<typeof report>;
type Line = Report["weights"][number];
function Plan({
  r,
  s,
  line,
}: {
  r: Report;
  s: PortfolioSnapshot;
  line?: Line;
}) {
  const [source, setSource] = useState("Cash");
  const [values, set] = useState<Record<string, string>>({});
  const input = (key: string, label: string, min = 0) => (
    <label>
      {label}
      <input
        type="number"
        step="any"
        min={min}
        value={values[key] ?? ""}
        onChange={(e) => set({ ...values, [key]: e.target.value })}
      />
    </label>
  );
  const n = (k: string) => (values[k] ? Number(values[k]) : NaN);
  const amount = n("amount"),
    reserve = n("reserve");
  const available =
    s.rawCash != null && s.balance != null
      ? Math.max(0, Math.min(s.rawCash, s.balance))
      : null;
  const funded =
    source === "Cash" ? available : line?.mark != null ? line.mark / 100 : null;
  const limit =
    funded == null
      ? null
      : Math.max(0, funded - (source === "Cash" ? reserve : 0));
  const result = compare(amount, n("stay"), n("next"), n("costs"), n("hurdle"));
  const blocked =
    limit == null ||
    !Number.isFinite(limit) ||
    amount > limit ||
    (reserve < 0 && source === "Cash") ||
    r.issue ||
    (source !== "Cash" && !!(line?.overlap || line?.pledged || line?.pending));
  return (
    <>
      <h2>What would justify a change?</h2>
      <Facts
        items={[
          ["Raw equity cash", money(s.rawCash)],
          ["Available balance", money(s.balance)],
          ["Holdings at reported prices", paise(r.value)],
        ]}
      />
      <p>
        Compare two uses of capital over the same horizon. Enter your own net
        return assumptions before switching costs. Cash uses the lower reported
        balance after your reserve. Settlement, taxes and actual buying power
        need separate checks.
      </p>
      <div className="pf-grid">
        <div>
          <label>
            Source
            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                set({});
              }}
            >
              <option>Cash</option>
              {line && (
                <option value="holding">Replace part of {line.symbol}</option>
              )}
            </select>
          </label>
          {source === "Cash" && input("reserve", "Cash to keep aside · ₹")}
          {input("amount", "Capital to compare · ₹")}
          {input(
            "stay",
            source === "Cash"
              ? "Expected cash return · %"
              : "Remaining return on the holding · %",
            -100,
          )}
          {input("next", "Alternative return · %", -100)}
          {input("costs", "Total switching costs and slippage · ₹")}
          {input("hurdle", "Extra return required for risk · %")}
        </div>
        <div aria-live="polite">
          <h3>After costs</h3>
          {result ? (
            <>
              <Facts
                items={[
                  ["Difference in ending value", money(result.net)],
                  ["Risk hurdle", money(result.required)],
                  [
                    "Alternative return needed",
                    result.breakEven.toFixed(2) + "%",
                  ],
                ]}
              />
              <p>
                {blocked
                  ? "Funding check unresolved. The amount exceeds the estimate, or cash, settlement or position data needs review."
                  : result.clears
                    ? "Your assumptions clear the hurdle. Test the downside and challenge both return estimates before drawing a conclusion."
                    : "The expected difference does not clear your hurdle. The numbers give no reason to switch."}
              </p>
            </>
          ) : (
            <p>
              Complete all fields. Costs must be less than capital. Enter zero
              for any costs you explicitly assume are absent.
            </p>
          )}
          <p>
            Costs are deducted before reinvestment. This compares hypothetical
            outcomes and cannot place an order.
          </p>
        </div>
      </div>
    </>
  );
}
export function Intelligence({
  s,
  notebook = false,
  discovery = false,
  onBook,
}: {
  s: PortfolioSnapshot;
  notebook?: boolean;
  discovery?: boolean;
  onBook?: (b: Book) => void;
}) {
  const r = report(s),
    leader = r.weights[0];
  const [page, open] = useState(0),
    [selected, pick] = useState(""),
    [shock, stress] = useState(-10);
  const [store, loaded] = useState<{ book: Book; raw: string | null } | null>(
    null,
  );
  const [busy, setBusy] = useState(false),
    [notice, say] = useState("");
  const [reviewId, choose] = useState("");
  const key = s.journalKey;
  useEffect(() => {
    if (!key) return;
    let active = true;
    readBook(key, s.stableKey)
      .then((x) => {
        if (active) {
          loaded(x);
          onBook?.(x.book);
        }
      })
      .catch(() => {
        if (active)
          say(
            "This browser’s journal could not be opened. Existing records are untouched.",
          );
      });
    return () => {
      active = false;
    };
  }, [key, s.stableKey]);
  const book = store?.book ?? { notes: [], reviews: [] };
  const line = r.weights.find((x) => x.id === selected) ?? leader;
  const current = book.notes.find((n) => n.security === line?.id);
  const latest = book.notes.filter(
    (e, i) => book.notes.findIndex((n) => n.security === e.security) === i,
  );
  const lastReviews = book.reviews.filter(
    (v, i) => book.reviews.findIndex((other) => other.entry === v.entry) === i,
  );
  const due = latest.filter((n) => {
    const review = lastReviews.find((v) => v.entry === n.id);
    return (
      n.due <= today() &&
      (!review ||
        review.result === "Unresolved" ||
        review.process === "Unassessed" ||
        new Date(review.created).toLocaleDateString("sv-SE", {
          timeZone: "Asia/Kolkata",
        }) < n.due)
    );
  });
  const missing = r.weights.filter(
    (l) => !latest.some((n) => n.security === l.id),
  );
  const entry = book.notes.find((n) => n.id === reviewId) ?? book.notes[0];
  const quote = (n: Thesis) =>
    r.weights.find((l) => l.id === n.security)?.last ?? null;
  const evaluated = new Set(
    lastReviews
      .filter((v) => v.process !== "Unassessed" && v.result !== "Unresolved")
      .map((v) => v.entry),
  );
  const lucky = lastReviews.filter(
    (v) => v.result === "Supported" && v.process === "Rule missed",
  ).length;
  const disciplined = lastReviews.filter(
    (v) => v.result === "Invalidated" && v.process === "Rules followed",
  ).length;
  const go = (n: number) => {
    open(n);
    say("");
  };
  const basis = r.value ? "reported value" : "reported cost";
  async function save(next: Book, msg: string) {
    if (!store || !key || busy) return false;
    setBusy(true);
    try {
      const raw = await saveBook(key, next, store.raw, s.stableKey);
      loaded({ book: next, raw });
      onBook?.(next);
      say(msg);
      return true;
    } catch {
      say(
        "Could not save. Keep a copy of your text and refresh to check for newer entries or blocked browser storage.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  const track = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!line || r.issue) return;
    const f = new FormData(e.currentTarget),
      v = (k: string) => String(f.get(k) ?? "").trim();
    const id = crypto.randomUUID(),
      budget = Number(v("budget")),
      realised = Number(v("realised")),
      floor = Number(v("floor"));
    if (
      !v("caseFor") ||
      !v("against") ||
      !v("invalid") ||
      (current && !v("revision")) ||
      !(budget > 0 && floor > 0) ||
      !(Number.isFinite(realised) && realised >= (current?.realised ?? 0)) ||
      (current && budget > current.budget)
    ) {
      say(
        "Complete the evidence fields and keep the risk budget within the previous limit.",
      );
      return;
    }
    const note: Thesis = {
      id,
      root: current?.root ?? id,
      security: line.id,
      symbol: line.symbol,
      created: new Date().toISOString(),
      due: v("due"),
      decision: v("decision"),
      caseFor: v("caseFor"),
      against: v("against"),
      invalid: v("invalid"),
      revision: v("revision"),
      floor,
      budget,
      realised,
      price: line.last ?? null,
      quantity: line.quantity,
      asOf: s.asOf,
    };
    void save(
      { ...book, notes: [note, ...book.notes] },
      "Recorded. Earlier versions remain in Decisions.",
    );
  };
  const review = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      v = (k: string) => String(f.get(k) ?? "").trim();
    if (!entry || !v("lesson") || !v("evidence")) {
      say("Add evidence and a lesson to test.");
      return;
    }
    const item: Review = {
      id: crypto.randomUUID(),
      entry: entry.id,
      created: new Date().toISOString(),
      result: v("result"),
      process: v("process"),
      evidence: v("evidence"),
      lesson: v("lesson"),
      price: quote(entry),
      asOf: s.asOf,
    };
    void save(
      { ...book, reviews: [item, ...book.reviews] },
      "Review recorded. The lesson is pending validation.",
    );
  };
  const position = (n: Thesis) => {
    const c = checks(n, quote(n), today());
    return (
      <p>
        {c.due ? "Review due" : "Review by " + date(n.due)} ·{" "}
        {quote(n) == null
          ? "Price unavailable"
          : c.breached
            ? "Price floor reached"
            : c.over
              ? "Distance to floor exceeds budget"
              : "Above price floor"}
        {r.weights.find((x) => x.id === n.security)?.quantity !== n.quantity &&
          " · Quantity changed or holding absent. Reassess the plan."}
      </p>
    );
  };
  return (
    <>
      <div hidden={!notebook}>
        {notebook && notice && <p role="status">{notice}</p>}
        {store ? (
          <Journal
            paid={!!s.historyEnabled}
            book={book}
            busy={busy}
            save={save}
            stable={!!s.stableKey}
          />
        ) : (
          <p>
            Journal unavailable until unlocked. To restore after a key change,
            use an empty browser profile with your encrypted backup. Keep the
            original browser data intact.
          </p>
        )}
      </div>
      <div hidden={!discovery}>
        {store ? (
          <Discovery
            enabled={!!s.historyEnabled}
            book={book}
            save={save}
            saving={busy}
          />
        ) : (
          <p>Unlock this browser’s journal to use Discovery.</p>
        )}
      </div>
      <section className="pf" hidden={notebook || discovery}>
        <div className="pf-index">
          {titles.map((t, i) => (
            <button key={t} onClick={() => go(i)} aria-pressed={page === i}>
              <small>0{i + 1}</small>
              {t}
            </button>
          ))}
        </div>
        {!notebook && notice && <p role="status">{notice}</p>}
        {r.issue && (
          <p role="alert">
            Weights paused. Verify duplicate symbols, quantities and average
            prices against Kite.
          </p>
        )}
        {page > 0 && page < 5 && line && (
          <label className="pf-select">
            Holding under review
            <select
              value={line.id}
              onChange={(e) => {
                pick(e.target.value);
                say("");
              }}
            >
              {r.weights.map((x, i) => (
                <option key={i} value={x.id}>
                  {x.symbol} · {x.venue} · {x.product}
                </option>
              ))}
            </select>
          </label>
        )}
        {page === 0 && (
          <>
            <span className="eyebrow">The private edition</span>
            <h2>
              {leader && r.base
                ? leader.symbol +
                  " accounts for " +
                  pct(leader.weight) +
                  " of " +
                  basis +
                  "."
                : r.issue
                  ? "The figures need a second look."
                  : "No positive holding quantities to analyse."}
            </h2>
            <Facts
              items={[
                ["Holdings at cost", paise(r.total)],
                ["Reported value", paise(r.value)],
                [
                  "Value less cost",
                  r.total && r.value ? paise(r.value - r.total) : "Unavailable",
                ],
                ["Available balance", money(s.balance)],
              ]}
            />
            <div className="pf-grid">
              <div>
                <h3>What deserves attention</h3>
                <p>
                  {r.weights.length === 1
                    ? "The account holds one security with recorded cost. Its underlying investments may be diversified."
                    : r.weights.length > 1 && r.base
                      ? "The largest two account for " +
                        pct(
                          r.weights
                            .slice(0, 2)
                            .reduce((a, x) => a + x.weight!, 0),
                        ) +
                        " of " +
                        basis +
                        "."
                      : "Confirm that holdings and unsettled deliveries agree with Kite."}
                </p>
                <p>
                  {r.long} long and {r.short} short net positions.{" "}
                  {r.overlaps
                    ? r.overlaps +
                      " holding symbols also appear in positions. Review them separately."
                    : "No matching open position symbols."}
                </p>
                <button className="link" onClick={() => go(1)}>
                  Read the risk assessment →
                </button>
              </div>
              <div>
                <h3>On the review list</h3>
                {store ? (
                  <>
                    <p>
                      {missing.length} holdings without a written thesis ·{" "}
                      {due.length} reviews due ·{" "}
                      {book.notes.length - evaluated.size} decisions awaiting
                      evaluation.
                    </p>
                    {due.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          choose(n.id);
                          go(5);
                        }}
                      >
                        {n.symbol} · Review due {date(n.due)} →
                      </button>
                    ))}
                    {missing.length > 0 && (
                      <button
                        className="link"
                        onClick={() => {
                          pick(missing[0].id);
                          go(3);
                        }}
                      >
                        Write a thesis for {missing[0].symbol} →
                      </button>
                    )}
                  </>
                ) : (
                  <p>Private journal unavailable in this session.</p>
                )}
                {latest
                  .filter((n) => {
                    const c = checks(n, quote(n), today());
                    return c.breached || c.over;
                  })
                  .map((n) => (
                    <div key={n.id}>
                      <strong>{n.symbol}</strong>
                      {position(n)}
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}
        {page === 1 && (
          <>
            <h2>Where the exposure sits</h2>
            <Facts
              items={[
                ["Largest weight", pct(leader?.weight ?? null)],
                [
                  "Effective holdings",
                  r.effective?.toFixed(2) ?? "Unavailable",
                ],
                ["Pending rows", r.pending],
                [
                  "Pledged rows",
                  s.holdings.some((x) => x.pledged == null)
                    ? "Unknown"
                    : r.pledged,
                ],
              ]}
            />
            <p>
              Weights use {basis}. Effective holdings is the number of equally
              weighted holdings with the same concentration. It cannot measure
              correlation, fund overlap or sector exposure.
            </p>
            {r.weights.map((x, i) => (
              <button
                className="pf-line"
                key={i}
                onClick={() => {
                  pick(x.id);
                  go(4);
                }}
              >
                <span>
                  {x.symbol} · {x.venue}
                </span>
                <span>{paise(r.value ? x.mark : x.cost)}</span>
                <strong>{pct(x.weight)}</strong>
                <i
                  style={{ width: pct(x.weight) === "—" ? "0" : pct(x.weight) }}
                />
              </button>
            ))}
            {line && r.base && (
              <div className="pf-grid">
                <div>
                  <h3>Stress one holding</h3>
                  <label>
                    {line.symbol} · {shock}% from{" "}
                    {r.value ? "reported price" : "average cost"}
                    <input
                      type="range"
                      min="-50"
                      max="50"
                      value={shock}
                      onChange={(e) => stress(+e.target.value)}
                    />
                  </label>
                  <p aria-live="polite">
                    With other holdings unchanged, the difference would be{" "}
                    {paise(
                      Math.round(
                        ((r.value ? line.mark! : line.cost) * shock) / 100,
                      ),
                    )}
                    , or {pct((line.weight! * shock) / 100)} of {basis}.
                  </p>
                </div>
                <div>
                  <h3>Outside this estimate</h3>
                  <p>
                    Cash, T+1 quantities, open positions and costs are excluded.
                    A gap can exceed a planned exit level. A price scenario
                    cannot establish the probability of loss.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
        {page === 2 && <Plan key={line?.id} r={r} s={s} line={line} />}
        {page === 3 && (
          <>
            <h2>What would change your mind?</h2>
            {!line || r.issue ? (
              <p>
                A holding with a verified cost row is needed to record a plan.
              </p>
            ) : !store ? (
              <p>
                Journal unavailable. Check browser storage and sign in again.
              </p>
            ) : (
              <>
                {current && (
                  <>
                    <h3>
                      {current.decision} · {date(current.created)}
                    </h3>
                    {position(current)}
                    <p>
                      Original quantity for this version · {current.quantity}.
                      Distance to the floor at the latest snapshot ·{" "}
                      {money(checks(current, quote(current), today()).downside)}
                      . Gaps and costs can increase losses.
                    </p>
                  </>
                )}
                <form
                  key={current?.id ?? line.id}
                  onSubmit={track}
                  autoComplete="off"
                >
                  <div className="pf-grid">
                    <div>
                      <label>
                        Decision
                        <select
                          name="decision"
                          defaultValue={current?.decision}
                        >
                          {[
                            "Monitor",
                            "Hold",
                            "Consider adding",
                            "Consider reducing",
                            "Reassess exit",
                            "Wait",
                          ].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                      {promptField(
                        "caseFor",
                        "What evidence supports the thesis?",
                        current?.caseFor,
                      )}
                      {promptField(
                        "against",
                        "Strongest opposing evidence and why the case survives",
                        current?.against,
                      )}
                      {promptField(
                        "invalid",
                        "What business or market evidence invalidates it?",
                        current?.invalid,
                      )}
                    </div>
                    <div>
                      <label>
                        Price floor · ₹
                        <input
                          name="floor"
                          type="number"
                          min="0.01"
                          step="0.01"
                          defaultValue={current?.floor}
                          required
                        />
                      </label>
                      <label>
                        Risk budget · ₹
                        <input
                          name="budget"
                          type="number"
                          min="0.01"
                          step="0.01"
                          max={current?.budget}
                          defaultValue={current?.budget}
                          required
                        />
                      </label>
                      <label>
                        Cumulative realised loss · ₹
                        <input
                          type="number"
                          min={current?.realised ?? 0}
                          step="0.01"
                          name="realised"
                          defaultValue={current?.realised ?? 0}
                          required
                        />
                      </label>
                      <label>
                        Review date · India
                        <input
                          name="due"
                          type="date"
                          min={today()}
                          required
                          defaultValue={current?.due}
                        />
                      </label>
                      {current &&
                        promptField(
                          "revision",
                          "New evidence, reason for revision and reassessed risks",
                        )}
                      <p>
                        Saving records your reasoning only. A floor is a review
                        trigger. No orders or continuous monitoring.
                      </p>
                      <button className="dark" disabled={busy}>
                        {current ? "Save revised thesis" : "Record decision"}
                      </button>
                    </div>
                  </div>
                </form>
              </>
            )}
          </>
        )}
        {page === 4 && (
          <>
            <h2>What the evidence supports</h2>
            {line && !r.issue ? (
              <>
                <Facts
                  items={[
                    ["Quantity", line.quantity],
                    ["Average cost", money(line.average)],
                    ["Last reported", money(line.last)],
                    ["Kite P&L", money(line.pnl)],
                  ]}
                />
                <div className="pf-grid">
                  <div>
                    <h3>{line.symbol} · The case</h3>
                    <p>
                      {line.last
                        ? "The reported price sits " +
                          pct(Math.abs(line.last / line.average - 1)) +
                          (line.last >= line.average ? " above" : " below") +
                          " average cost."
                        : "No usable price was supplied. Only cost and quantity can be checked."}{" "}
                      {line.weight === 1
                        ? "Every rupee of measured holding exposure depends on this security."
                        : "Its weight is " +
                          pct(line.weight) +
                          " of " +
                          basis +
                          "."}
                    </p>
                    <p>
                      {line.overlap
                        ? "An open position shares this symbol. Direction and product must be reconciled before estimating net risk."
                        : line.pending
                          ? "Pending delivery makes settled quantity an incomplete picture."
                          : line.pledged
                            ? "Collateral is reported. Check its availability before assuming it can be sold."
                            : "No pending delivery or matching open position was flagged."}
                    </p>
                  </div>
                  <div>
                    <h3>The strongest objection</h3>
                    <p>
                      {line.last == null
                        ? "Without a dated price there is no return evidence."
                        : line.last >= line.average
                          ? "A gain since purchase cannot distinguish a durable improvement from a broad rally."
                          : "A lower price can reflect deteriorating fundamentals. The original purchase price says little about fair value."}
                    </p>
                    <p>
                      Check the latest filing, cash generation and relevant
                      benchmark. For funds, inspect constituent weights and
                      tracking difference. These inputs are absent from this
                      snapshot.
                    </p>
                    {current ? (
                      <>
                        <p>Your invalidation test · {current.invalid}</p>
                        {position(current)}
                      </>
                    ) : (
                      <p>No written invalidation test on this browser.</p>
                    )}
                    <button className="link" onClick={() => go(3)}>
                      Examine the thesis →
                    </button>
                  </div>
                </div>
                <p>
                  Independent verdict · Insufficient evidence for a trade. Price
                  direction alone cannot establish a cause or expected return.
                </p>
              </>
            ) : (
              <p>No reliable holding row available.</p>
            )}
          </>
        )}
        {page === 5 && (
          <>
            <h2>Was it a good decision?</h2>
            <Facts
              items={[
                ["Recorded versions", book.notes.length],
                ["Evaluated versions", evaluated.size],
                ["Reviews", book.reviews.length],
                [
                  "Process gaps",
                  book.reviews.filter((v) => v.process === "Rule missed")
                    .length,
                ],
              ]}
            />
            {!entry ? (
              <p>
                Record a thesis to start an evaluation history. Closed holdings
                remain available for review here.
              </p>
            ) : (
              <>
                <label>
                  Original decision
                  <select
                    value={entry.id}
                    onChange={(e) => {
                      choose(e.target.value);
                      say("");
                    }}
                  >
                    {book.notes.map((n, i) => (
                      <option value={n.id} key={n.id}>
                        #{book.notes.length - i} · {n.symbol} · {n.decision} ·{" "}
                        {date(n.created)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="pf-grid">
                  <div>
                    <h3>At the time</h3>
                    <p>
                      {entry.asOf} · {entry.quantity} units ·{" "}
                      {money(entry.price)} per unit
                    </p>
                    <p>{entry.caseFor}</p>
                    <p>Opposing case · {entry.against}</p>
                    <p>Invalidation · {entry.invalid}</p>
                    <p>
                      Floor {money(entry.floor)} · Budget {money(entry.budget)}
                      {" · Remaining after losses " +
                        money(
                          Math.max(0, entry.budget - (entry.realised ?? 0)),
                        )}
                    </p>
                    {entry.revision && (
                      <>
                        <p>Revision · {entry.revision}</p>
                        <button
                          className="link"
                          onClick={() => choose(entry.root)}
                        >
                          Read original decision →
                        </button>
                      </>
                    )}
                    {position(entry)}
                    <p>
                      {entry.price && quote(entry)
                        ? "Unadjusted price change since the decision · " +
                          pct(quote(entry)! / entry.price - 1) +
                          ". Excludes corporate actions, cash flows and costs."
                        : "No comparable price pair. Verify the outcome independently."}
                    </p>
                  </div>
                  <form key={entry.id + book.reviews.length} onSubmit={review}>
                    <h3>Review the process separately</h3>
                    <label>
                      Thesis outcome
                      <select name="result">
                        <option>Unresolved</option>
                        <option>Supported</option>
                        <option>Invalidated</option>
                      </select>
                    </label>
                    <label>
                      Decision process
                      <select name="process">
                        <option>Unassessed</option>
                        <option>Rules followed</option>
                        <option>Rule missed</option>
                      </select>
                    </label>
                    {promptField(
                      "evidence",
                      "What happened? Cite the evidence.",
                    )}
                    {promptField(
                      "lesson",
                      "What should be tested before the next decision?",
                    )}
                    <button className="dark" disabled={busy}>
                      Append review
                    </button>
                  </form>
                </div>
                <h3>Process and outcome</h3>
                <p>
                  Using the latest review of each decision, {lucky} supported
                  cases had a missed rule and {disciplined} invalidated cases
                  followed the plan.{" "}
                  {lucky > 0
                    ? "Check whether a favourable outcome is masking a process error. "
                    : ""}
                  {disciplined > 0
                    ? "Review the assumption that failed before changing the rule. "
                    : ""}
                  These are self-assessments. Revisions of one thesis do not
                  count as independent trades.
                </p>
                <h3>Lessons awaiting validation</h3>
                <p>
                  Reviews are observations. They never change rules,
                  recommendations or risk limits automatically.
                </p>
                {book.reviews.map((v) => (
                  <details key={v.id}>
                    <summary>
                      {book.notes.find((n) => n.id === v.entry)?.symbol} ·{" "}
                      {date(v.created)} · {v.result} · {v.process}
                    </summary>
                    <p>
                      {v.asOf} · {money(v.price)}
                    </p>
                    <p>{v.evidence}</p>
                    <p>{v.lesson}</p>
                    <button onClick={() => choose(v.entry)}>
                      View recorded case
                    </button>
                  </details>
                ))}
              </>
            )}
          </>
        )}
        {page === 6 &&
          (store ? (
            <Ask book={book} snapshot={s} save={save} busy={busy} />
          ) : (
            <p>
              Waiting for the encrypted journal. Check browser storage if it
              cannot open.
            </p>
          ))}
        {(page === 3 || page === 5 || page === 6) && (
          <small>
            Encrypted on this browser only. Clearing site data or changing the
            app secret can make records unavailable. Nothing here changes your
            Kite account.
          </small>
        )}
      </section>
    </>
  );
}
