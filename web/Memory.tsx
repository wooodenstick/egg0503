import React, { useEffect, useState } from "react";
import { api, cash, pc, type Lab, type Entry } from "./main";

type Props = { l: Lab; act: (a: string, p: object) => void; busy: boolean };
const names = ["Morning", "Midday", "Closing", "Weekend"];
type Print = {
  date: string;
  revision: number;
  edition: number;
  title: string;
  body: string;
  picture: string;
};
export function useImprint(l: Lab, page: number, edition: number) {
  const [fault, set] = useState("");
  useEffect(() => {
    if (page !== 0) return;
    const article = document.querySelector(".page-0")!;
    const title = article.querySelector("h1")!.textContent!;
    const copy = (el: Element) => {
      const cloned = el.cloneNode(true) as HTMLElement;
      cloned
        .querySelectorAll(".bookmark,.read,.link,.notice,svg")
        .forEach((x) => x.remove());
      return [...cloned.childNodes]
        .map(function extract(n): string {
          if (n.nodeType === 3) return n.textContent || "";
          return [...n.childNodes].map(extract).join(" ");
        })
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    };
    const body = [
      l.mode + " · Mock data",
      ...Array.from(
        article.querySelectorAll(
          ".alerts button,.brief p,.byline,.features section,.storyrow,#part7,.list,.sectorrow,.tape>div",
        ),
        copy,
      ),
    ].join("\n");
    const picture = article.querySelector("img")?.getAttribute("src") || "";
    let active = true;
    set("");
    api("editions", l.token, {
      revision: l.revision,
      edition,
      title,
      body,
      picture,
    }).catch(() => {
      if (active) set("Edition could not be filed. Refresh to retry.");
    });
    return () => {
      active = false;
    };
  }, [l, page, edition]);
  return fault;
}
export function Editions() {
  const [list, store] = useState<Print[]>([]),
    [error, E] = useState(""),
    [i, I] = useState(-1);
  useEffect(() => {
    api("editions")
      .then(store)
      .catch((e) => E(e.message));
  }, []);
  const v = list[i];
  return (
    <section className="memory">
      <span className="eyebrow">The bound volumes</span>
      <h2>Past editions</h2>
      <p>
        Each edition is filed on first viewing at a given revision. Its text
        stays separate from later performance.
      </p>
      {error ||
        (!list.length ? (
          "No editions filed yet."
        ) : (
          <select
            aria-label="Past editions"
            value={i}
            onChange={(e) => I(Number(e.target.value))}
          >
            <option value={-1}>Choose an edition</option>
            {list.map((x, j) => (
              <option key={j} value={j}>
                {x.date} · {names[x.edition]} · #{x.revision}
              </option>
            ))}
          </select>
        ))}
      {v && (
        <article className="reprint">
          <small>
            {v.date} · {names[v.edition]} · Original text
          </small>
          <h2>{v.title}</h2>
          {/^\/assets\/(steel|power|clinic|sealink)\.(png|webp)$/.test(
            v.picture,
          ) && (
            <figure>
              <img
                src={v.picture.replace(/\.png$/, ".webp")}
                alt="Original cover illustration"
              />
              <figcaption>AI illustration</figcaption>
            </figure>
          )}
          {v.body.split("\n").map((s, j) => (
            <p key={j}>{s}</p>
          ))}
          <button onClick={() => window.print()}>Print edition / PDF</button>
        </article>
      )}
    </section>
  );
}
function Letter({ l, month }: { l: Lab; month: boolean }) {
  const start = l.t - l.book.curve.length + 1;
  const key = (i: number) =>
    month
      ? l.dates[i].slice(0, 7)
      : Math.floor((Date.parse(l.dates[i]) / 86400000 + 3) / 7);
  const periods = [
    ...new Set(l.dates.slice(start).map((_, j) => key(j + start))),
  ].reverse();
  const [idx, S] = useState(0);
  const group = periods[idx] ?? periods[0];
  const dates = l.dates
    .map((_, i) => i)
    .filter((i) => i >= start && key(i) === group);
  const first = dates[0],
    end = dates.at(-1)!,
    initial = l.book.curve[first - start - 1] ?? 100000000;
  const values = l.book.curve.slice(first - start, end - start + 1);
  let peak = initial,
    dd = 0;
  for (const v of values) {
    peak = Math.max(v, peak);
    dd = Math.max(dd, peak - v);
  }
  const diff = values.at(-1)! - initial;
  const events = l.events.filter((e) => dates.includes(e.t));
  const count = (t: string) => events.filter((e) => e.type === t).length;
  const mature = l.archive.filter(
    (r, i, a) =>
      r.q > 0 &&
      dates.includes(r.asof) &&
      r.asof + 5 <= end &&
      r.outcome != null &&
      a.findIndex((v) => v.id === r.id && v.q > 0) === i,
  );
  const weak = mature.filter((x) => x.outcome! <= 0);
  return (
    <details>
      <summary>
        {month ? "Monthly performance review" : "The editor’s weekly letter"}
      </summary>
      <select
        aria-label={month ? "Month" : "Week"}
        value={idx}
        onChange={(e) => S(Number(e.target.value))}
      >
        {periods.map((p, i) => (
          <option key={p} value={i}>
            {l.dates.find((_, j) => j >= start && key(j) === p)} onwards
          </option>
        ))}
      </select>
      <article>
        <small>
          {l.dates[first]} — {l.dates[end]} · {dates.length} recorded sessions ·
          Mock data
        </small>
        <h2>
          {count("Open")
            ? "Where we put capital to work"
            : "A period without new entries"}
        </h2>
        <p>
          We opened {count("Open")} positions, reduced {count("Reduce")} and
          closed {count("Close")}. You deferred {count("Defer")} ideas and
          rejected {count("Reject") + count("Skip")}.{" "}
          {count("Open") === 0
            ? "There is no obligation to put idle capital to work."
            : "The ledger includes entry costs and reserves an exit fee on each open position."}
        </p>
        <p>
          Equity moved from {cash(initial)} to {cash(initial + diff)} (
          {pc((diff / initial) * 100)}). The largest decline from a peak within
          this period was {cash(dd)}.{" "}
          {dd
            ? "Review the decisions preceding that decline before drawing conclusions from net returns."
            : "The sample is too limited to establish resilience."}
        </p>
        <p>
          {mature.length
            ? weak.length +
              " of " +
              mature.length +
              " eligible ideas with five sessions of follow-up failed to gain. These are price moves before fees, counted once per symbol and signal date."
            : "No eligible ideas from this period have a full five-session outcome yet."}{" "}
          {weak.length
            ? "Revisit " + weak[0].name + " and its opposing case."
            : ""}
        </p>
        <p>
          {count("Open") &&
          events.some((e) => e.type === "Open" && !e.note.trim())
            ? "An entry lacked written reasoning. A favourable outcome would not repair that gap."
            : "Keep the original objection alongside each decision. A winning trade alone cannot validate the method."}
        </p>
      </article>
    </details>
  );
}
function Postmortem({ l, e, index }: { l: Lab; e: Entry; index: number }) {
  const earlier = l.events.slice(0, index);
  const at = earlier
    .map((x) => x.type === "Open" && x.decision === e.decision)
    .lastIndexOf(true);
  if (at < 0) return null;
  const entry = earlier[at],
    r = entry.snapshot!;
  const exits = [
    ...earlier
      .slice(at)
      .filter((v) => v.decision === e.decision && v.type === "Reduce"),
    e,
  ];
  const total = exits.reduce((a, b) => a + b.pnl, 0);
  const fees = exits.reduce(
    (a, b) => a + 1000 + Math.ceil((b.q * b.fill * 18) / 10000),
    1000 + Math.ceil((entry.entry * entry.q * 18) / 10000),
  );
  const result = l.archive.find((v) => v.id === r.id)?.outcome;
  return (
    <details>
      <summary>
        {e.symbol} · {l.dates[e.t]} · {cash(total)}
      </summary>
      <p>
        {e.reason} after {e.t - entry.t} sessions. Net including{" "}
        {exits.length - 1} partial exits and {cash(fees)} costs. Original stress
        allowance {cash(entry.originalRisk ?? r.stressLoss)}.
      </p>
      <p>
        <b>Your process</b> · {entry.note || "No written rationale."}{" "}
        {entry.q <= r.q
          ? "Size respected the recorded ceiling."
          : "Review the size exception."}{" "}
        {e.reason === "Manual paper exit" && !e.note
          ? "No exit reason was recorded."
          : e.note}
      </p>
      <p>
        <b>The research desk</b> · {r.thesis} {r.against}{" "}
        {result == null
          ? "The original five-session test is still pending."
          : "The independent five-session price move was " +
            pc(result) +
            ". " +
            (result <= 0
              ? "The continuation case failed this directional check."
              : "The move supports direction only, not the timing of the exit.")}
      </p>
      <p>
        {-total > (entry.originalRisk ?? r.stressLoss)
          ? "Loss exceeded the stress estimate. Investigate gap and fill assumptions."
          : "The realised loss stayed inside the original stress estimate."}{" "}
        Review execution independently of whether the trade made money.
      </p>
    </details>
  );
}
export function Review({ l, act, busy }: Props) {
  return (
    <section className="memory">
      <h2>Letters and reviews</h2>
      <Letter l={l} month={false} />
      <Letter l={l} month />
      <details>
        <summary>Trade retrospectives</summary>
        {!l.events.some((e) => e.type === "Close") && (
          <p>The first retrospective appears after a position closes.</p>
        )}
        {l.events.map((e, i) =>
          e.type === "Close" ? (
            <Postmortem key={i} l={l} e={e} index={i} />
          ) : null,
        )}
      </details>
      <details>
        <summary>Lessons to test</summary>
        <p>
          State what went wrong, a falsifiable prediction and the evidence that
          would disprove it. Lessons stay outside the ranking engine.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            act("lesson", {
              symbol: data.get("company"),
              note: data.get("lesson"),
            });
          }}
        >
          <select name="company" aria-label="Lesson company">
            {l.rows.map((r) => (
              <option key={r.symbol}>{r.symbol}</option>
            ))}
          </select>
          <label>
            Hypothesis
            <input name="lesson" required maxLength={600} />
          </label>
          <button disabled={busy}>File for testing</button>
        </form>
        {l.events
          .filter((x) => x.type === "Lesson")
          .map((x, i) => {
            const outcome = l.archive.find((r) => r.id === x.decision)?.outcome;
            return (
              <section key={i}>
                <p>
                  {x.symbol} · Unvalidated · {x.note}
                </p>
                <p>
                  {outcome == null
                    ? "Five-session follow-up pending."
                    : "Five-session price change " +
                      pc(outcome) +
                      ". One observation cannot validate a rule."}
                </p>
              </section>
            );
          })}
      </details>
    </section>
  );
}
export function Governance({ l, act, busy }: Props) {
  const [key, K] = useState(l.methods[0].key);
  const last = [...l.events].reverse().find((e) => e.method === key);
  const paused = last && last.type !== "Approve";
  return (
    <details className="memory">
      <summary>Method governance</summary>
      <p>
        Suspending a method removes its signals from future paper decisions.
        Existing positions keep their limits. Research backtests still include
        the suspended rule.
      </p>
      <label>
        Method
        <select value={key} onChange={(e) => K(e.target.value)}>
          {l.methods.map((m) => (
            <option key={m.key} value={m.key}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <h3>{paused ? "Suspended" : "Available in simulation"}</h3>
      {last && (
        <p>
          {l.dates[last.t]} · {last.note}
        </p>
      )}
      {paused && (
        <p>
          Paper revalidation starts after five fresh sessions. The test uses
          only post-suspension bars for fills, 10 basis points of additional
          slippage per side and the current limits. The illustrative minimum is
          three completed trades and positive net profit. Passing never enables
          real recommendations.
        </p>
      )}
      {last?.test?.start && (
        <p>
          {last.test.start} to {last.test.end} · {last.test.trades} trades ·{" "}
          {cash(last.test.net)} ·{" "}
          {last.test.passed
            ? "Passed. Awaiting explicit approval."
            : "Failed. Remains suspended."}
        </p>
      )}
      <form
        key={key + l.revision}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const a = (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
            "value",
          );
          if (
            a &&
            (a !== "approve" ||
              confirm(
                "Explicitly approve this revalidated method for paper use only?",
              ))
          )
            act(a, { method: key, note: data.get("reason") });
        }}
      >
        <label>
          Evidence and rationale
          <input name="reason" required maxLength={600} />
        </label>
        <button
          disabled={
            busy || (!!paused && (l.mode !== "Normal" || l.t - last.since! < 5))
          }
          value={paused ? "revalidate" : "suspend"}
        >
          {paused ? "Run revalidation" : "Suspend method"}
        </button>
        {paused && last.test?.passed && last.t === l.t && (
          <button disabled={busy} value="approve">
            Approve for paper use
          </button>
        )}
      </form>
    </details>
  );
}
