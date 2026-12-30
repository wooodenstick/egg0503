import React, { useState, useEffect } from "react";
import type { Lab, Row } from "./main";

const editions = ["Morning", "Midday", "Closing", "Weekend"];
const art: Record<string, string[]> = {
  Industrials: ["steel", "Rolled steel on the factory floor"],
  Healthcare: ["clinic", "The hospital corridor"],
  Power: ["power", "Transmission lines across the hills"],
  Transport: ["sealink", "Bandra–Worli Sea Link, Mumbai"],
};
const pct = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2) + "%";
type Story = {
  id: string;
  title: string;
  body: string;
  sector: string;
  date: string;
  note?: Row;
};
type Visit = {
  t: number;
  mode: string;
  eligible: string[];
  holdings: string[];
  market: number;
  events: number;
};
function stored<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("ge.paper." + key) || "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
function persist(key: string, data: unknown) {
  try {
    localStorage.setItem("ge.paper." + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function usePublication(l: Lab) {
  const [edition, select] = useState(2);
  const [panel, show] = useState("");
  const [saved, setSaved] = useState<Story[]>(() => stored("saved", []));
  const [prefs, setPrefs] = useState(() =>
    stored("prefs", { size: 1, wide: false }),
  );
  const [failed, fail] = useState(false);
  const [last, setLast] = useState<Visit | null>(() => stored("visit", null));
  const [story, read] = useState<Story | null>(null);
  const current = {
    t: l.t,
    mode: l.mode,
    eligible: l.rows.filter((r) => r.q).map((r) => r.symbol),
    holdings: l.book.positions.map((h) => h.symbol),
    market: l.market,
    events: l.events.length,
  };
  useEffect(() => {
    if (!persist("visit", current)) fail(true);
  }, [l]);
  useEffect(() => {
    if (!persist("prefs", prefs)) fail(true);
  }, [prefs]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show("");
        read(null);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  const changes: string[] = [];
  if (!last || last.t > l.t || last.events > current.events)
    changes.push("This is your first visit to this run on this browser.");
  else {
    if (current.t !== last.t)
      changes.push(
        "Five-session basket return moved from " +
          pct(last.market) +
          " to " +
          pct(current.market) +
          ".",
      );
    if (current.mode !== last.mode)
      changes.push(
        "Research status changed from " +
          last.mode +
          " to " +
          current.mode +
          ".",
      );
    for (const k of ["eligible", "holdings"] as const) {
      const add = current[k].filter((s) => !last[k].includes(s)),
        drop = last[k].filter((s) => !current[k].includes(s));
      const group = k === "eligible" ? "the shortlist" : "the portfolio";
      if (add.length) changes.push(add.join(", ") + " joined " + group + ".");
      if (drop.length) changes.push(drop.join(", ") + " left " + group + ".");
    }
    if (current.events > last.events)
      changes.push(
        "New journal entries: " + (current.events - last.events) + ".",
      );
    if (!changes.length)
      changes.push(
        "No change in the shortlist, portfolio holdings or research status.",
      );
  }
  const toggle = (s: Story) => {
    const next = saved.some((v) => v.id === s.id)
      ? saved.filter((v) => v.id !== s.id)
      : [s, ...saved];
    setSaved(next);
    if (!persist("saved", next)) fail(true);
  };
  const mark = (s: Story) => {
    const on = saved.some((v) => v.id === s.id);
    return (
      <button className="bookmark" aria-pressed={on} onClick={() => toggle(s)}>
        <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true">
          <path
            d="M1 1H13V16L7 12L1 16Z"
            stroke="currentColor"
            fill={on ? "currentColor" : "none"}
          />
        </svg>
        {on ? "Saved" : "Save"}
      </button>
    );
  };
  const note = (r: Row) =>
    mark({
      id:
        "research/" +
        l.dates[r.asof] +
        "/" +
        r.id +
        "/" +
        (r.revision ?? l.revision),
      date: l.dates[r.asof],
      title: r.name,
      body: r.thesis,
      sector: r.sector,
      note: { ...r, bars: [], savedDate: l.dates[r.asof] },
    });
  return {
    prefs,
    setPrefs,
    edition,
    select,
    panel,
    show,
    saved,
    toggle,
    mark,
    note,
    changes,
    failed,
    story,
    read,
    reset: () => {
      setLast(null);
      select(2);
      show("");
    },
  };
}
type Paper = ReturnType<typeof usePublication>;
type Props = {
  paper: Paper;
  l: Lab;
  go: (i: number) => void;
  open: (r: Row) => void;
};
export function Tools({
  paper: p,
  go,
  open,
  front,
}: { paper: Paper; front: boolean } & Pick<Props, "go" | "open">) {
  const { prefs, setPrefs, panel, show } = p;
  const tabs = ["Contents", "Since your visit", "Reading list", "Type"];
  return (
    <>
      <div className="tools">
        {front && (
          <div className="editions" aria-label="Editions">
            {editions.map((e, i) => (
              <button
                key={e}
                aria-pressed={p.edition === i}
                onClick={() => {
                  p.select(i);
                  p.read(null);
                  show("");
                }}
              >
                {e}
              </button>
            ))}
          </div>
        )}
        <div className="utility">
          {tabs.map((x) => (
            <button
              key={x}
              aria-expanded={panel === x}
              onClick={() => {
                p.read(null);
                show(panel === x ? "" : x);
              }}
            >
              {x}
              {x === "Reading list"
                ? " (" + p.saved.length + ")"
                : x === "Type"
                  ? " Aa"
                  : ""}
            </button>
          ))}
        </div>
      </div>
      {p.failed && (
        <div role="alert">
          Browser storage unavailable. Changes may only last until you reload.
        </div>
      )}
      {panel && (
        <section className="sheet">
          <div className="line">
            <h2>{panel === "Type" ? "Reading preferences" : panel}</h2>
            <button onClick={() => show("")}>Dismiss ×</button>
          </div>
          {panel === tabs[0] && (
            <div className="index">
              {[
                "Lead story",
                "The opening note",
                "Against consensus",
                "Under the surface",
                "In numbers",
                "The watch",
                "On the shortlist",
                "Market pulse",
                "Dispatches",
                "Sector strength",
              ].map((x, i) => (
                <button
                  key={x}
                  onClick={() => {
                    go(0);
                    if (i >= 6) p.select(2);
                    requestAnimationFrame(() =>
                      document.getElementById("part" + i)?.scrollIntoView(),
                    );
                  }}
                >
                  <small>{String(i + 1).padStart(2, "0")}</small>
                  {x}
                </button>
              ))}
            </div>
          )}
          {panel === tabs[1] && (
            <>
              {p.changes.map((x) => (
                <p key={x}>{x}</p>
              ))}
              <button className="link" onClick={() => go(6)}>
                View journal →
              </button>
            </>
          )}
          {panel === tabs[2] && (
            <>
              <small>Saved on this browser · Read-only copies</small>
              {!p.saved.length && (
                <p>
                  Use the bookmark beside a story or research note to keep it
                  here.
                </p>
              )}
              {p.saved.map((s) => (
                <div key={s.id} className="savedrow">
                  <button
                    onClick={() => {
                      if (s.note) open(s.note);
                      else {
                        show("");
                        p.read(s);
                        window.scrollTo(0, 0);
                      }
                    }}
                  >
                    <small>{s.date}</small>
                    {s.title}
                  </button>
                  <button onClick={() => p.toggle(s)}>Remove</button>
                </div>
              ))}
            </>
          )}
          {panel === tabs[3] && (
            <div className="preferences">
              <label>
                Text size{" "}
                <select
                  value={prefs.size}
                  onChange={(e) =>
                    setPrefs({ ...prefs, size: Number(e.target.value) })
                  }
                >
                  {[0.9, 1, 1.15, 1.3].map((n, i) => (
                    <option key={n} value={n}>
                      {["Small", "Standard", "Large", "Extra large"][i]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={prefs.wide}
                  onChange={() => setPrefs({ ...prefs, wide: !prefs.wide })}
                />{" "}
                More line spacing
              </label>
              <button onClick={() => setPrefs({ size: 1, wide: false })}>
                Reset
              </button>
            </div>
          )}
        </section>
      )}
      {p.story && (
        <section className="sheet">
          <div className="line">
            <small>Saved story · {p.story.date} · Mock data</small>
            <button
              onClick={() => {
                p.read(null);
                show(tabs[2]);
              }}
            >
              Close story ×
            </button>
          </div>
          <h2>{p.story.title}</h2>
          <p>{p.story.body}</p>
          {p.mark(p.story)}
        </section>
      )}
    </>
  );
}
export function Cover({ sector }: { sector: string }) {
  const [file, caption] = art[sector] || art.Transport;
  return (
    <figure>
      <img
        fetchPriority="high"
        sizes="(max-width: 680px) 93vw, (max-width: 1000px) 46vw, (max-width: 1660px) 52vw, 860px"
        srcSet={`/assets/${file}-640.webp 640w, /assets/${file}-960.webp 960w, /assets/${file}.webp 1536w`}
        src={"/assets/" + file + ".webp"}
        alt={caption}
      />
      <figcaption>
        <span>{caption}</span>
        <span>AI illustration</span>
      </figcaption>
    </figure>
  );
}
export function Priority({ l, go }: Pick<Props, "l" | "go">) {
  const due = l.book.positions.filter(
    (h) =>
      h.mark <= h.stop + (h.entry - h.stop) * 0.25 ||
      h.mark >= h.target ||
      l.t - h.t >= 4,
  );
  const exits = l.events.filter((e) => e.t === l.t && e.type === "Close");
  if (!exits.length && !l.book.positions.length) return null;
  return (
    <div className="alerts">
      {due.map((h) => (
        <button key={h.symbol} onClick={() => go(5)}>
          Review {h.symbol} ·{" "}
          {h.mark >= h.target
            ? "Target reached"
            : l.t - h.t >= 4
              ? "Five-session expiry approaching"
              : "Within the final quarter of the entry-to-stop range"}{" "}
          →
        </button>
      ))}
      {exits.map((e, i) => (
        <button key={i} onClick={() => go(6)}>
          {e.symbol} closed · {e.reason || "See journal"} →
        </button>
      ))}
      {l.book.positions.length > 0 && (
        <button onClick={() => go(5)}>
          Open positions ({l.book.positions.length}) · Stress risk ₹
          {(l.book.risk / 100).toLocaleString("en-IN")} →
        </button>
      )}
    </div>
  );
}
export function Front({
  l,
  paper: p,
  go,
  open,
  headline,
  standfirst,
  children,
}: Props & {
  headline: string;
  standfirst: string;
  children: React.ReactNode;
}) {
  const n = p.edition,
    close = n === 2,
    week = n === 3;
  const covered = !["Incomplete", "Stale"].includes(l.mode);
  const blocked = l.mode !== "Normal";
  const stocks = l.rows.filter((r) => r.kind === "Equity");
  const moves = stocks
    .map((r) => {
      const b = r.bars,
        [o, , , c] = b.at(-1)!,
        prior = b.at(-2)![3];
      const price = n === 0 ? o : n === 1 ? (o + c) / 2 : c;
      return { r, v: week ? r.r : 100 * (price / prior - 1) };
    })
    .sort((a, b) => b.v - a.v);
  const first = moves[0],
    last = moves.at(-1)!,
    up = moves.filter((m) => m.v > 0).length;
  const sector = Object.entries(l.sectors).sort((a, b) => b[1] - a[1])[0];
  const best = l.rows.find((r) => r.q > 0);
  const basis = [
    "Opening prices against the prior close",
    "Midday estimate · Mean of open and close, compared with the prior close",
    "Closing prices · Five-session sector returns",
    "Rolling review · Five completed sessions",
  ][n];
  const period = [
    "at the open",
    "in the midday estimate",
    "at the close",
    "over five sessions",
  ][n];
  const lead =
    close || !covered
      ? headline
      : week
        ? sector[0] + " tops the five-session table"
        : first.r.name +
          " " +
          (first.v > 0 ? "leads" : "holds up best") +
          " " +
          period;
  const deck =
    close || !covered
      ? standfirst
      : up +
        " of nine stocks rose " +
        period +
        ". " +
        first.r.name +
        " ranked first (" +
        pct(first.v) +
        "), while " +
        last.r.name +
        " came last (" +
        pct(last.v) +
        ").";
  const image = !covered
    ? "Transport"
    : close || week
      ? sector[0]
      : first.r.sector;
  const date = l.dates[l.t];
  const save = (title: string, body: string) =>
    p.mark({
      id: [date, n, title, body].join("/"),
      title,
      body,
      sector: image,
      date,
    });
  const avg = moves.reduce((a, m) => a + m.v, 0) / moves.length;
  const against = moves
    .filter((m) => (avg >= 0 ? m.v < 0 : m.v > 0))
    .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
  const gap = first.v - last.v;
  const watch = close
    ? l.rows.find(
        (r) =>
          !r.q &&
          r.kind === "Equity" &&
          !l.book.positions.some((h) => h.symbol === r.symbol),
      )
    : undefined;
  const columns = [
    [
      "The opening note",
      [
        "A first look at the open",
        "Halfway through the session",
        "How the day ended",
        "The week in perspective",
      ][n],
      "The nine stocks averaged " +
        pct(avg) +
        " " +
        period +
        ". " +
        (up > 4
          ? "More than half traded above the comparison price."
          : "Fewer than half traded above the comparison price.") +
        (n === 1
          ? " This is a reconstruction using the close, unavailable in real time."
          : ""),
    ],
    [
      "Against consensus",
      against ? against.r.name + " breaks ranks" : "No clear outlier",
      against
        ? "The basket averaged " +
          pct(avg) +
          ". " +
          against.r.name +
          " moved the other way, at " +
          pct(against.v) +
          ". The comparison measures market direction, not analyst sentiment."
        : "No stock moved against the basket’s direction. This column compares prices, not analyst forecasts.",
    ],
    [
      "Under the surface",
      first.r.name + " and " + last.r.name,
      "The distance between the best and worst returns was " +
        gap.toFixed(2) +
        " percentage points. The average masks that spread.",
    ],
    [
      "In numbers",
      up + " / 9",
      "Stocks above their starting price " +
        period +
        ". Each stock counts once, regardless of size.",
    ],
    [
      "The watch",
      blocked ? "New entries on hold" : watch?.name || last.r.name,
      blocked
        ? "Research is for inspection only while the restriction is in place."
        : watch
          ? watch.event + ". " + (watch.issues.join(" · ") || watch.against)
          : "At " +
            pct(last.v) +
            ", the weakest return raises a question for the next session. Will the gap with the basket narrow?",
    ],
  ];
  return (
    <>
      <Priority l={l} go={go} />
      <div className={"brief issue" + n} id="part0">
        <div className="story">
          <span className="eyebrow">
            {close
              ? "Daily briefing"
              : editions[n] + (week ? " review" : " edition")}
          </span>
          <h1>{lead}</h1>
          <p>{deck}</p>
          <div className="storyactions">
            <button
              className="read"
              onClick={() =>
                !covered
                  ? go(9)
                  : close
                    ? best
                      ? open(best)
                      : go(1)
                    : document.getElementById("part6")?.scrollIntoView()
              }
            >
              {!covered
                ? "Check coverage"
                : close
                  ? best
                    ? "Read the " + best.name + " analysis"
                    : "Review the exclusions"
                  : "See all nine stocks"}{" "}
              →
            </button>
          </div>
        </div>
        <Cover sector={image} />
      </div>
      <div className="byline">
        <small>{basis} · Mock data</small>
        {save(lead, deck + " " + basis + ".")}
      </div>
      <div className="features">
        {columns.map(([label, title, body], i) => {
          if (!covered) {
            title = "Awaiting fresh evidence";
            body = "This column is on hold until coverage returns.";
          }
          return (
            <section id={"part" + (i + 1)} key={label}>
              <span className="eyebrow">{label}</span>
              <h2>{title}</h2>
              <p>{body}</p>
              {covered && (
                <div className="line">
                  {save(label + " · " + title, body + " " + basis + ".")}
                  {i === 4 && watch && !blocked && (
                    <button onClick={() => open(watch)}>Read note →</button>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
      {close ? (
        children
      ) : (
        <section id="part6" className="tape">
          <h2>{editions[n]} returns</h2>
          <p>
            {basis}. These figures are illustrative. Paper plans use the closing
            edition.
          </p>
          {covered &&
            moves.map(({ r, v }) => (
              <div key={r.symbol}>
                <strong>{r.name}</strong>
                <small>{r.sector}</small>
                <span>{pct(v)}</span>
              </div>
            ))}
          <button
            className="read"
            onClick={() => {
              p.select(2);
              window.scrollTo(0, 0);
            }}
          >
            Return to the closing edition →
          </button>
        </section>
      )}
    </>
  );
}
