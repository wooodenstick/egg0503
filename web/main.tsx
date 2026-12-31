import { Review, Governance, Editions, useImprint } from "./Memory";

import { Feature, Decision, Holding, Comparison } from "./Folio";
import "./style.css";
import { usePublication, Front, Tools } from "./Publication";
import "./publication.css";
import "./folio.css";
import { Research, LocalReview, type Method } from "./Research";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Intelligence } from "./Intelligence";
import type { PortfolioSnapshot } from "./portfolio";
import { analyse, type AccountRow } from "./portfolio";

type Limits = {
  deployment: number;
  correlated: number;
  daily: number;
  weekly: number;
  drawdown: number;
  risk: number;
  aggregate: number;
  allocation: number;
  sector: number;
};
export type Row = {
  savedDate?: string;
  signals: string[];
  binding: string[];
  cluster: string[];
  reportAge: number;
  sectorReturn: number;
  symbol: string;
  name: string;
  sector: string;
  kind: string;
  p: number;
  r: number;
  day: number;
  excess: number;
  sales: number;
  margin: number;
  event: string;
  against: string;
  eventDate: string;
  age: number;
  liquidity: number;
  volume: number;
  paths: string[];
  issues: string[];
  verdict: string;
  stop: number;
  target: number;
  stress: number;
  thesis: string;
  id: string;
  asof: number;
  expires: string;
  q: number;
  debit: number;
  loss: number;
  stressLoss: number;
  gain: number;
  fees: number;
  headroom: number;
  limits: Limits;
  mode: string;
  bars: number[][];
  outcome?: number;
  record?: number;
  revision?: number;
};
export type Entry = {
  quote?: string;
  acceptedAt?: number;
  revised?: number;
  previous?: number;
  method?: string;
  since?: number;
  test?: {
    net: number;
    trades: number;
    passed: boolean;
    start: string;
    end: string;
  };

  originalRisk?: number;
  debited?: number;
  symbol: string;
  t: number;
  q: number;
  entry: number;
  type: string;
  reason: string;
  decision: string;
  note: string;
  pnl: number;
  fill: number;
  mark: number;
  risk: number;
  target: number;
  stop: number;
  sector: string;
  snapshot?: Row;
};
export type Lab = {
  methods: Method[];
  token: string;
  t: number;
  dates: string[];
  limit: number;
  rows: Row[];
  market: number;
  mode: string;
  limits: Limits;
  revision: number;
  events: Entry[];
  archive: Row[];
  basket: number[];
  sectors: Record<string, number>;
  book: {
    losses: { daily: number; weekly: number; drawdown: number };
    curve: number[];
    cash: number;
    realised: number;
    unrealised: number;
    deployed: number;
    risk: number;
    positions: Entry[];
  };
  experiment: {
    symbol: string;
    start: string;
    end: string;
    pnl: number;
    netPct: number;
    sample: string;
  }[];
};
const names = [
  "Briefing",
  "Opportunities",
  "Market",
  "Securities",
  "Dispatches",
  "Portfolio",
  "Journal",
  "Archive",
  "Methodology",
  "Settings",
];
const icons = [
  "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "M3 12h18M12 3v18M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0",
  "M3 18l6-7 4 3 8-10M15 4h6v6",
  "M3 21h18M5 18V6l7-3v15M12 9h7v9M8 9h1M8 13h1M15 13h1",
  "M4 4h14v16H4zM18 8h3v11l-1 1h-2M7 8h8M7 12h8M7 16h4",
  "M10 3a9 9 0 1 0 11 11H10zM14 3v7h7a8 8 0 0 0-7-7",
  "M5 3h14v18H5zM8 3v18M11 8h5M11 12h5",
  "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
  "M3 6l9-4 9 4-9 4zM3 11l9 4 9-4M3 16l9 4 9-4",
  "M3 6h5m4 0h9M3 17h10m4 0h4M8 4h4v4H8zM13 15h4v4h-4z",
  "M4 12h16m-6-6 6 6-6 6",
  "M5 5l14 14M5 19 19 5",
  "M5 12h14M12 5v14",
  "M4 5h16M4 12h16M4 19h16",
];
const Icon = ({ n }: { n: number }) => (
  <svg
    aria-hidden="true"
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={icons[n]} />
  </svg>
);
const cash = (x: number) =>
  x == null
    ? "—"
    : (x < 0 ? "−" : "") +
      "₹" +
      Math.abs(x / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const pc = (x: number) => (x > 0 ? "+" : "") + x.toFixed(2) + "%";
const change = (v: number) => (
  <span className={"change " + (v > 0 ? "up" : v < 0 ? "down" : "")}>
    {pc(v)}
  </span>
);
const date = (x: string) =>
  new Date(x + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const tag = (x: string) => <span className="tag">{x}</span>;
function Plot({
  values,
  dates = [],
  mini = false,
  price = false,
}: {
  values: number[];
  dates?: string[];
  mini?: boolean;
  price?: boolean;
}) {
  const [hover, H] = useState<number | null>(null);
  const w = mini ? 88 : 580,
    h = mini ? 27 : 165,
    pad = mini ? 2 : 23,
    low = Math.min(...values),
    high = Math.max(...values);
  const x = (i: number) => (i * w) / (values.length - 1),
    y = (v: number) => pad + ((high - v) / (high - low || 1)) * (h - 2 * pad);
  const fmt = (v: number) => (price ? cash(v) : v.toFixed(2));
  const i =
    hover === null ? values.length - 1 : Math.min(hover, values.length - 1);
  const d = values.map((v, j) => (j ? "L" : "M") + x(j) + " " + y(v)).join(" ");
  return (
    <div className={mini ? "mini" : "chart"}>
      {!mini && (
        <div className="charthead" aria-live="polite">
          <strong>{fmt(values[i])}</strong>
          {change(100 * (values[i] / values[0] - 1))}
          <small>{hover === null ? "30 sessions" : date(dates[i])}</small>
        </div>
      )}
      <svg
        tabIndex={mini ? undefined : 0}
        onBlur={() => H(null)}
        onKeyDown={(e) => {
          if (!mini && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            H(
              Math.max(
                0,
                Math.min(
                  values.length - 1,
                  i + (e.key === "ArrowLeft" ? -1 : 1),
                ),
              ),
            );
          }
        }}
        role="img"
        aria-label={"From " + fmt(values[0]) + " to " + fmt(values.at(-1)!)}
        viewBox={"0 0 " + w + " " + h}
        preserveAspectRatio="none"
        onPointerMove={(e) => {
          if (!mini) {
            const r = e.currentTarget.getBoundingClientRect();
            H(
              Math.max(
                0,
                Math.round(
                  ((e.clientX - r.left) / r.width) * (values.length - 1),
                ),
              ),
            );
          }
        }}
        onMouseLeave={() => H(null)}
      >
        {!mini &&
          [0.07, 0.36, 0.65, 0.94].map((f) => (
            <line
              key={f}
              x2={w}
              y1={f * h}
              y2={f * h}
              stroke="#e7e7e7"
              strokeDasharray="3 4"
            />
          ))}
        <path
          d={d}
          stroke="#1b1b1b"
          strokeLinejoin="round"
          fill="none"
          vectorEffect="non-scaling-stroke"
          strokeWidth={mini ? 1.4 : 2}
        />
        {!mini && (
          <>
            <line
              x1={x(i)}
              x2={x(i)}
              y2={h}
              stroke="#aaa"
              strokeDasharray="3 3"
            />
            {[low, high].map((v, k) => (
              <g key={k}>
                <circle
                  cx={x(values.indexOf(v))}
                  cy={y(v)}
                  r="4"
                  fill="white"
                  stroke="#111"
                />
                <text
                  x={x(values.indexOf(v))}
                  y={y(v) + (k ? -10 : 18)}
                  fontSize="14"
                  textAnchor={
                    values.indexOf(v) < 3
                      ? "start"
                      : values.indexOf(v) > 26
                        ? "end"
                        : "middle"
                  }
                >
                  {k ? "High" : "Low"}
                </text>
              </g>
            ))}
            <circle cx={x(i)} cy={y(values[i])} r="4" fill="#111" />
          </>
        )}
      </svg>
      {!mini && (
        <>
          <div className="ticks">
            {[0, 7, 14, 21, 29].map((j) => (
              <span key={j}>{date(dates[j]).slice(0, -5)}</span>
            ))}
          </div>
          <div className="chartnote">
            <small>
              Fig. 01 · {price ? "Closing price" : "Equal-weight basket"} ·
              Simulated series
            </small>
            <div>
              {[low, high].map((v, j) => (
                <button key={j} onClick={() => H(values.indexOf(v))}>
                  {j ? "High" : "Low"} {fmt(v)} ·{" "}
                  {date(dates[values.indexOf(v)]).slice(0, -5)}
                </button>
              ))}
              <button onClick={() => H(null)}>Latest</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
function Stats({ pairs }: { pairs: [string, React.ReactNode][] }) {
  return (
    <div className="stats">
      {pairs.map(([key, v]) => (
        <div key={key}>
          <small>{key}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <p className="empty">{children}</p>;
}
declare const __PAPER_DEMO__: boolean;
const demo = typeof __PAPER_DEMO__ !== "undefined" && __PAPER_DEMO__;
import { demoRequest, prepareSimulation } from "./demo-client";
async function api(path: string, token?: string, body?: object) {
  if (demo && path.startsWith("kite/")) {
    const response = await fetch("/api/kite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: path.slice(5) }),
      cache: "no-store",
    });
    const result = await response.json().catch(() => null);
    if (!response.ok)
      throw Error(result?.detail || "Private access unavailable.");
    return result;
  }
  if (demo) return demoRequest(path, body);
  const r = await fetch(
    "/api/" + path,
    token
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Lab-Token": token },
          body: JSON.stringify(body || {}),
        }
      : {},
  );
  if (!r.ok) {
    const x = await r.json().catch(() => null);
    throw Error(
      typeof x?.detail === "string"
        ? x.detail
        : "Request failed. Refresh the lab and check the local service.",
    );
  }
  return r.json();
}
async function mount(root: HTMLElement) {
  try {
    window.addEventListener(
      "ledgerblocked",
      () => {
        const warning = document.createElement("p");
        warning.id = "ledger-warning";
        warning.setAttribute("role", "alert");
        warning.textContent =
          "Close older Golden Egg tabs to finish restoring your saved ledger.";
        root.before(warning);
      },
      { once: true },
    );
    const first = await api("lab");
    document.getElementById("ledger-warning")?.remove();
    root.removeAttribute("inert");
    function App() {
      const [lab, set] = useState<Lab>(first);
      return <Desk lab={lab} set={set} />;
    }
    createRoot(root).render(<App />);
  } catch (error) {
    root.removeAttribute("inert");
    createRoot(root).render(
      <main>
        <h1>Golden Egg</h1>
        <p role="alert">{String(error)}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </main>,
    );
  }
}
export function FrontPage({ lab }: { lab: Lab }) {
  return <Desk lab={lab} set={() => {}} />;
}
function Desk({ lab: L, set }: { lab: Lab; set: (v: Lab) => void }) {
  const paper = usePublication(L);
  const fromKite =
    typeof location !== "undefined" && location.hash.startsWith("#kite");
  const [privateView, showPrivate] = useState(fromKite);
  const [page, P] = useState(fromKite ? 5 : 0),
    [drawer, D] = useState<Row | null>(null),
    [query, Q] = useState(""),
    [filter, F] = useState("All"),
    [message, M] = useState(""),
    [busy, B] = useState(false),
    [menu, U] = useState(false),
    [showAll, A] = useState(false);
  const { rows, book: b, dates, t, mode, limits } = L;
  const eligible = rows.filter((r) => r.q > 0),
    best = eligible[0];
  const rising = rows.filter((r) => r.kind === "Equity" && r.day > 0).length;
  const sectors = Object.entries(L.sectors).sort((a, b) => b[1] - a[1]);
  const covered = !["Stale", "Incomplete"].includes(mode);
  const go = (n: number) => {
    if (location.hash.startsWith("#kite")) history.replaceState(null, "", "/");
    showPrivate(false);
    paper.show("");
    paper.read(null);
    P(n);
    Q("");
    F("All");
    D(null);
    M("");
    U(false);
    A(false);
    window.scrollTo(0, 0);
  };
  const match = (r: Row) =>
    [r.symbol, r.sector, r.name, r.event, r.verdict, r.kind, r.id, ...r.paths]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase());
  const open = (r: Row) => {
    M("");
    D(r);
    if (demo && r.bars) prepareSimulation();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        D(null);
        U(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  async function act(action: string, payload: object = {}) {
    if (busy) return;
    B(true);
    M("");
    try {
      const result = await api("lab", L.token, {
        action,
        revision: L.revision,
        ...payload,
      });
      if (action === "restart") paper.reset();
      set(result);
      if (action !== "accept" && action !== "highlight") D(null);
      M(
        (
          {
            accept: "Plan accepted. No paper position opened.",
            defer: "Deferred for review in Journal.",
            reject: "Rejection recorded.",
            investigate: "Research question added to Journal.",
            highlight: "Annotation saved.",
            revise: "Revision recorded.",
            suspend: "Method suspended.",
            revalidate: "Validation recorded. See the method review.",
            approve: "Approved for paper use only.",
            lesson: "Lesson filed for testing.",
            open: "Paper position recorded.",
            close: "Paper exit recorded.",
            reduce: "Partial paper exit recorded.",
            note: "Research note saved.",
            skip: "Decision to pass recorded.",
            advance: "Simulation advanced one session.",
            restart: "New simulation started.",
            settings: "Simulation settings updated.",
          } as Record<string, string>
        )[action],
      );
    } catch (e) {
      M((e as Error).message);
    } finally {
      B(false);
    }
  }
  const toolbar = (options: string[] = []) => (
    <div className="toolbar">
      <input
        placeholder="Search this section"
        aria-label="Search"
        value={query}
        onChange={(e) => {
          Q(e.target.value);
          A(false);
        }}
      />
      {options.length > 0 && (
        <select
          aria-label="Filter"
          value={filter}
          onChange={(e) => F(e.target.value)}
        >
          {["All", ...options].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      )}
    </div>
  );
  const table = (rs: Row[]) =>
    rs.length ? (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Instrument",
                "Sector",
                "Last close",
                "5 sessions",
                "30 sessions",
                "Assessment",
                "",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rs.map((r) => (
              <tr key={r.symbol} onClick={() => open(r)}>
                <td>
                  <button className="symbol">{r.symbol}</button>
                  <small>{r.name}</small>
                </td>
                <td>{r.sector}</td>
                <td>{cash(r.p)}</td>
                <td>{change(r.r)}</td>
                <td>
                  <Plot mini values={r.bars.map((b) => b[3])} />
                </td>
                <td>{tag(r.verdict)}</td>
                <td>
                  <Icon n={10} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <Empty>
        {covered
          ? "No instruments match this view."
          : "Research coverage is incomplete."}
      </Empty>
    );
  const sectorBlock = (
    <div className="sector" id="part9">
      <h2>Sector strength</h2>
      <small>Equal weight · 5 sessions</small>
      {sectors.map(([s, v]) => (
        <div key={s} className="sectorrow">
          <span>{s}</span>
          <div className="bar">
            <i
              style={{
                width:
                  (Math.abs(v) * 50) /
                    Math.max(...sectors.map((x) => Math.abs(x[1])), 0.1) +
                  "%",
                ...(v >= 0 ? { left: "50%" } : { right: "50%" }),
              }}
            />
          </div>
          <b>{pc(v)}</b>
        </div>
      ))}
    </div>
  );
  const market = (
    <div className="split">
      <div>
        <h2>Market basket</h2>
        <small>9 fictional equities · Rebased to 100</small>
        <Plot values={L.basket} dates={dates.slice(-30)} />
      </div>
      {sectorBlock}
    </div>
  );
  const news = (rs: Row[]) =>
    rs.map((r) => (
      <button key={r.symbol} className="list" onClick={() => open(r)}>
        <small>{date(r.eventDate)}</small>
        <strong>{r.event}</strong>
        <span>{r.symbol}</span>
        <Icon n={10} />
      </button>
    ));
  const issue = String(t - 89).padStart(3, "0");
  const leader = sectors[0][0] === "Industrials" ? "Industrial" : sectors[0][0];
  const counts = [
    "None",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
  ];
  const dayName = new Date(dates[t] + "T00:00:00Z").toLocaleDateString(
    "en-GB",
    { weekday: "long", timeZone: "UTC" },
  );
  const headline = !covered
    ? "Research incomplete"
    : mode === "Suspended"
      ? "A pause in paper trading"
      : !best
        ? "No trades clear the bar"
        : sectors[0][1] < 0
          ? "Every sector loses ground"
          : leader +
            (rising >= 7
              ? " stocks lead a broad advance"
              : rising <= 2
                ? " stocks stand out as most shares fall"
                : " stocks lead a divided market");
  const standfirst = !covered
    ? "Required observations are missing or out of date. The research desk cannot judge this session until coverage returns."
    : mode === "Suspended"
      ? "New entries are on hold while the method is under review. Existing positions remain under observation."
      : counts[rising] +
        " of nine stocks closed higher today. " +
        (best
          ? best.name +
            (best.r === 0
              ? " ended flat"
              : (best.r > 0 ? " gained " : " lost ") +
                Math.abs(best.r).toFixed(2) +
                "%") +
            " over five sessions and " +
            (eligible.length === 1
              ? "was the only security to make the shortlist."
              : "topped a shortlist of " +
                (counts[eligible.length]?.toLowerCase() ?? eligible.length) +
                ".")
          : "No new position met both the research and risk requirements.");
  const intros = [
    "",
    "Where the evidence points, and where it falls short.",
    "Nine stocks, four sectors and the breadth behind the move.",
    "Company reports, price histories and the case against each idea.",
    "Developments from the fictional companies in this edition.",
    "How much capital is at work, and how much is at risk?",
    "A record of paper trades, decisions to pass and notes from the desk.",
    "What we knew at the time, measured against the next five sessions.",
    "Ten ways to test a market idea. Each faces the same limits on capital and risk.",
    "Set the limits for this paper portfolio.",
  ];
  const filing = useImprint(L, page, paper.edition);
  const journal = [...L.events].reverse();
  const allowedAdvance = covered && t < L.limit && !busy;
  const heading = (title: string, n: number, button: string) => (
    <div className="heading">
      <h2>{title}</h2>
      <button className="link" onClick={() => go(n)}>
        {button}
        <Icon n={10} />
      </button>
    </div>
  );
  return (
    <>
      <div
        className={"publication" + (paper.prefs.wide ? " spaced" : "")}
        style={{ "--scale": paper.prefs.size } as React.CSSProperties}
      >
        <main inert={drawer ? true : undefined}>
          <header>
            <div className="mast">
              <div className="dateline">
                <b>
                  {privateView
                    ? "Personal portfolio"
                    : dayName + ", " + date(dates[t])}
                </b>
                <span>
                  {privateView ? "Zerodha Kite" : "Issue No. " + issue} &nbsp; /
                  &nbsp; India
                </span>
              </div>
              <button className="brand" onClick={() => go(0)}>
                Golden Egg
              </button>
              <div className="right">
                <span>
                  {privateView
                    ? "Private edition"
                    : demo
                      ? "Browser demo · Mock data"
                      : "Paper edition · Mock data"}
                </span>
                {privateView ? (
                  <button onClick={() => go(0)}>
                    Paper edition <Icon n={10} />
                  </button>
                ) : (
                  <button
                    onPointerEnter={demo ? prepareSimulation : undefined}
                    disabled={!allowedAdvance}
                    onClick={() => act("advance")}
                  >
                    {busy ? "Updating…" : "Next session"} <Icon n={10} />
                  </button>
                )}
              </div>
            </div>
            <div className="mobilebar">
              <span>
                {privateView
                  ? "Private edition · Kite"
                  : date(dates[t]) + " · No. " + issue}
              </span>
              <button
                aria-label="Navigation"
                aria-expanded={menu}
                onClick={() => U(!menu)}
                className="menu"
              >
                {menu ? "Close" : "Sections"} <Icon n={menu ? 11 : 13} />
              </button>
            </div>
            <nav className={menu ? "shown" : ""} aria-label="Sections">
              {names.map((name, i) => (
                <button
                  aria-current={page === i ? "page" : undefined}
                  key={name}
                  onClick={() => go(i)}
                >
                  {name}
                </button>
              ))}
            </nav>
          </header>
          {!privateView && (
            <Tools paper={paper} front={page === 0} go={go} open={open} />
          )}
          <section className={"edition page-" + page}>
            {page !== 0 && (
              <div className="title">
                <div>
                  <span className="eyebrow">
                    Section {String(page + 1).padStart(2, "0")} / 10
                  </span>
                  <h1>{names[page]}</h1>
                </div>
                <p>
                  {page === 5 && privateView
                    ? "Account snapshot from Zerodha. Only you can see this view after signing in."
                    : intros[page]}
                </p>
              </div>
            )}
            {filing && <p role="alert">{filing}</p>}
            {message && !drawer && (
              <div className="notice" role="status">
                {message}
                <button onClick={() => M("")} aria-label="Dismiss">
                  <Icon n={11} />
                </button>
              </div>
            )}
            {!privateView && mode !== "Normal" && (
              <div className="notice">
                {mode} · New paper entries blocked. Values below are for
                inspection only.<button onClick={() => go(9)}>Settings</button>
              </div>
            )}
            {page === 0 && (
              <>
                <Front
                  l={L}
                  paper={paper}
                  open={open}
                  go={go}
                  headline={headline}
                  standfirst={standfirst}
                >
                  <div className="columns">
                    <div id="part6">
                      {heading("On the shortlist", 1, "All opportunities")}
                      {eligible.length ? (
                        eligible.map((r, i) => (
                          <button
                            key={r.symbol}
                            className="storyrow"
                            onClick={() => open(r)}
                          >
                            <span className="number">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <span>
                              <strong>{r.name}</strong>
                              <small>{r.event}</small>
                            </span>
                            <Plot mini values={r.bars.map((b) => b[3])} />
                            <span className="return">
                              {change(r.r)}
                              <small>5 sessions</small>
                            </span>
                            <Icon n={10} />
                          </button>
                        ))
                      ) : (
                        <Empty>
                          {covered
                            ? "No paper entries for this edition."
                            : "Incomplete coverage. The shortlist is on hold."}
                        </Empty>
                      )}
                    </div>
                    <div id="part7">
                      {heading("Market pulse", 2, "Markets")}
                      <small>
                        Nine equities · Equal weight · Rebased to 100
                      </small>
                      <Plot values={L.basket} dates={dates.slice(-30)} />
                    </div>
                  </div>
                  <div className="columns">
                    <div id="part8">
                      {heading("Dispatches", 4, "All reports")}
                      {news(
                        [...rows].sort((a, b) => a.age - b.age).slice(0, 4),
                      )}
                    </div>
                    {sectorBlock}
                  </div>
                </Front>
              </>
            )}
            {page === 1 && (
              <>
                <p>
                  We rank each group by its five-session return above the
                  basket. Each company appears once, even when several methods
                  flag it.
                </p>
                <Comparison l={L} open={open} />
                {toolbar(["Paper eligible", "Rejected", "Blocked"])}
                {table(
                  rows.filter(
                    (r) =>
                      match(r) && (filter === "All" || filter === r.verdict),
                  ),
                )}
              </>
            )}
            {page === 2 && (
              <>
                <Stats
                  pairs={[
                    ["Five-session return", change(L.market)],
                    ["Advancing", rising],
                    [
                      "Declining",
                      rows.filter((r) => r.kind === "Equity" && r.day < 0)
                        .length,
                    ],
                    ["Coverage", covered ? "9 equities" : "Incomplete"],
                  ]}
                />
                {market}
                <h2>Sector constituents</h2>
                {toolbar(sectors.map((s) => s[0]))}
                {table(
                  rows.filter(
                    (r) =>
                      r.kind === "Equity" &&
                      match(r) &&
                      (filter === "All" || r.sector === filter),
                  ),
                )}
              </>
            )}
            {page === 3 && (
              <>
                <p></p>
                {toolbar(["Equity", "ETF"])}
                {table(
                  rows.filter(
                    (r) => match(r) && (filter === "All" || r.kind === filter),
                  ),
                )}
              </>
            )}
            {page === 4 && (
              <>
                <p></p>
                {toolbar()}
                {news([...rows].filter(match).sort((a, b) => a.age - b.age))}
                {!rows.some(match) && <Empty>No matching events.</Empty>}
              </>
            )}
            {page === 5 && (
              <div className="toolbar">
                <button
                  aria-pressed={!privateView}
                  onClick={() => {
                    history.replaceState(null, "", "/");
                    showPrivate(false);
                  }}
                >
                  Paper ledger
                </button>
                <button
                  aria-pressed={privateView}
                  onClick={() => showPrivate(true)}
                >
                  My Zerodha portfolio
                </button>
              </div>
            )}
            {page === 5 && privateView && <KitePanel token={L.token} />}
            {page === 5 && !privateView && (
              <>
                <Stats
                  pairs={[
                    ["Available cash", cash(b.cash)],
                    ["Market value", cash(b.deployed)],
                    ["Realised P&L", cash(b.realised)],
                    ["Open P&L after exit fees", cash(b.unrealised)],
                  ]}
                />
                <h2>Loss capacity</h2>
                <p>
                  Marked to simulated liquidation value. Open stress risk is
                  reserved against each limit before any new entry.
                </p>
                {(["daily", "weekly", "drawdown"] as const).map((k, i) => (
                  <div className="pair" key={k}>
                    <span>{["Day loss", "Week loss", "Peak drawdown"][i]}</span>
                    <b>
                      {cash(b.losses[k])} / {cash(limits[k] * 100)}
                    </b>
                  </div>
                ))}
                <div className="pair">
                  <span>Capital deployed</span>
                  <b>
                    {cash(b.deployed)} / {cash(limits.deployment * 100)}
                  </b>
                </div>
                <p>Equity after exit costs {cash(b.curve.at(-1)!)}</p>
                <h2>Open positions</h2>
                {!b.positions.length && (
                  <Empty>
                    No open positions.{" "}
                    <button className="link" onClick={() => go(1)}>
                      Explore the paper queue <Icon n={10} />
                    </button>
                  </Empty>
                )}
                {b.positions.map((h) => (
                  <article key={h.symbol}>
                    <div className="heading">
                      <h2>
                        {h.symbol} · {h.q} units
                      </h2>
                      <button onClick={() => open(h.snapshot!)}>
                        Original plan
                      </button>
                    </div>
                    <Stats
                      pairs={[
                        ["Paper entry", cash(h.entry)],
                        ["Mark", cash(h.mark)],
                        ["Planned stop", cash(h.stop)],
                        ["Target", cash(h.target)],
                        ["Net P&L", cash(h.pnl)],
                        ["Stress risk", cash(h.risk)],
                      ]}
                    />
                    <button
                      disabled={!covered || busy}
                      onClick={() => {
                        if (
                          confirm(
                            "Close " +
                              h.symbol +
                              " at the simulated mark of " +
                              cash(h.mark) +
                              "?",
                          )
                        ) {
                          const note = prompt("Optional exit rationale", "");
                          if (note !== null)
                            act("close", { symbol: h.symbol, note });
                        }
                      }}
                    >
                      Close paper position
                    </button>
                    <Holding l={L} h={h} act={act} busy={busy} />
                    {h.originalRisk != null && (
                      <p>
                        Original stress allowance {cash(h.originalRisk)} · Loss
                        debits {cash(h.debited ?? 0)} · Remaining{" "}
                        {cash(Math.max(0, h.originalRisk - (h.debited ?? 0)))}
                      </p>
                    )}
                    {h.q > 1 && (
                      <details key={h.q}>
                        <summary>Reduce this position</summary>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            act("reduce", {
                              symbol: h.symbol,
                              q: Number(f.get("units")),
                              note: f.get("reason"),
                            });
                          }}
                        >
                          <p>
                            Sell part of the holding at the simulated mark. An
                            additional exit fee applies. The original stop,
                            target and deadline remain fixed.
                          </p>
                          <label>
                            Units to sell
                            <input
                              name="units"
                              required
                              type="number"
                              min={1}
                              max={h.q - 1}
                            />
                          </label>
                          <label>
                            Reason for reducing
                            <input required name="reason" maxLength={600} />
                          </label>
                          <button disabled={!covered || busy}>
                            Record reduction
                          </button>
                        </form>
                      </details>
                    )}
                  </article>
                ))}
                <h2>Exposure</h2>
                <p>
                  Stressed loss on open trades is {cash(b.risk)} against a
                  simulated limit of {cash(limits.aggregate * 100)}. Gaps can
                  exceed this estimate.
                </p>
                {sectors.map(([s]) => (
                  <div className="pair" key={s}>
                    <span>{s}</span>
                    <b>
                      {cash(
                        b.positions
                          .filter((p) => p.sector === s)
                          .reduce((v, p) => v + p.mark * p.q, 0),
                      )}
                    </b>
                  </div>
                ))}
              </>
            )}
            {page === 6 && <Review l={L} act={act} busy={busy} />}
            {page === 6 && (
              <>
                <p>
                  Add a note from any security to keep your reasoning alongside
                  your trades.
                </p>
                {toolbar([
                  "Accept",
                  "Defer",
                  "Reject",
                  "Investigate",
                  "Open",
                  "Reduce",
                  "Close",
                  "Revise",
                  "Note",
                  "Highlight",
                  "Lesson",
                  "Suspend",
                  "Revalidate",
                  "Approve",
                  "Skip",
                ])}
                {journal
                  .filter(
                    (e) =>
                      (filter === "All" || filter === e.type) &&
                      (e.symbol + " " + e.note + " " + (e.reason || ""))
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                  )
                  .map((e, i) => (
                    <article key={i}>
                      <div className="line">
                        <strong>
                          {e.type} · {e.symbol}
                        </strong>
                        <small>{date(dates[e.t])}</small>
                      </div>
                      {e.quote && <blockquote>{e.quote}</blockquote>}
                      {e.type === "Revise" && <p>New stop {cash(e.stop)}</p>}
                      {!!e.q && (
                        <p>
                          {e.q} units at{" "}
                          {cash(e.fill ?? e.entry ?? e.snapshot?.p!)} {e.reason}{" "}
                          {e.pnl != null ? " · Net " + cash(e.pnl) : ""}
                        </p>
                      )}
                      <p>{e.note}</p>
                      {["Accept", "Defer", "Investigate"].includes(e.type) && (
                        <button
                          className="link"
                          onClick={() =>
                            open(rows.find((x) => x.symbol === e.symbol)!)
                          }
                        >
                          Review current evidence
                        </button>
                      )}
                      {e.snapshot && (
                        <button onClick={() => open(e.snapshot!)}>
                          View assessment
                        </button>
                      )}
                    </article>
                  ))}
                {!journal.some(
                  (e) =>
                    (filter === "All" || filter === e.type) &&
                    (e.symbol + " " + e.note + " " + (e.reason || ""))
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                ) && <Empty>No matching journal entries.</Empty>}
              </>
            )}
            {page === 7 && <Editions />}
            {page === 7 && (
              <>
                <p>
                  The return beside each entry measures the price change,
                  regardless of whether a trade took place.
                </p>
                {toolbar(["Paper eligible", "Rejected", "Blocked"])}
                {L.archive
                  .filter(
                    (r) =>
                      match(r) && (filter === "All" || r.verdict === filter),
                  )
                  .slice(0, showAll ? undefined : 30)
                  .map((r) => (
                    <button
                      className="list archive"
                      key={r.record}
                      onClick={() => open(r)}
                    >
                      <small>
                        {date(dates[r.asof])} · #{r.record}
                      </small>
                      <strong>
                        {r.symbol} · {r.verdict}
                      </strong>
                      {r.outcome == null ? (
                        <span>Pending</span>
                      ) : (
                        change(r.outcome)
                      )}
                      <Icon n={10} />
                    </button>
                  ))}
                {!L.archive.some(
                  (r) => match(r) && (filter === "All" || r.verdict === filter),
                ) && <Empty>No matching records.</Empty>}
                {!showAll &&
                  L.archive.filter(
                    (r) =>
                      match(r) && (filter === "All" || r.verdict === filter),
                  ).length > 30 && (
                    <button onClick={() => A(true)}>Show all snapshots</button>
                  )}
              </>
            )}
            {page === 8 && <Governance l={L} act={act} busy={busy} />}
            {page === 8 && <Research key={L.revision} lab={L} />}
            {page === 9 && (
              <>
                <button
                  className="link"
                  onClick={() => {
                    go(5);
                    showPrivate(true);
                  }}
                >
                  Open my Zerodha portfolio →
                </button>
                <form
                  key={L.revision}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    act("settings", {
                      mode: f.get("mode"),
                      limits: Object.fromEntries(
                        Object.keys(limits).map((k) => [k, Number(f.get(k))]),
                      ),
                    });
                  }}
                >
                  <h2>Paper trading limits</h2>
                  <p>
                    These fictional limits apply to new paper entries only.
                    Existing plans retain their original levels.
                  </p>
                  <label>
                    Data and method state
                    <select name="mode" defaultValue={mode}>
                      {["Normal", "Incomplete", "Stale", "Suspended"].map(
                        (x) => (
                          <option key={x}>{x}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <div className="fields">
                    {Object.entries(limits).map(([k, v]) => (
                      <label key={k}>
                        {
                          {
                            risk: "Stress risk per position",
                            aggregate: "Total open stress risk",
                            allocation: "Capital per position",
                            sector: "Capital per sector",
                            deployment: "Total deployment",
                            correlated: "Correlated exposure",
                            daily: "Daily loss",
                            weekly: "Weekly loss",
                            drawdown: "Peak drawdown",
                          }[k]
                        }
                        (₹)
                        <input
                          type="number"
                          name={k}
                          min={1}
                          max={1000000}
                          defaultValue={v}
                          required
                        />
                      </label>
                    ))}
                  </div>
                  <button className="dark" disabled={busy}>
                    Save paper limits
                  </button>
                </form>

                <article>
                  <h2>New simulation</h2>
                  <p>
                    Start a new paper ledger and return to the first session.
                    Earlier decisions stay outside this view.
                  </p>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Start a fresh fictional portfolio? This hides the previous run.",
                        )
                      )
                        act("restart");
                    }}
                  >
                    Start new run
                  </button>
                </article>
              </>
            )}
          </section>
          <footer>
            <button onClick={() => go(0)}>Golden Egg</button>
            {demo && !privateView && (
              <button
                onClick={async () => {
                  try {
                    await api("kite/clear", L.token);
                    if (typeof BroadcastChannel !== "undefined") {
                      const channel = new BroadcastChannel("egg-private");
                      channel.postMessage("clear");
                      channel.close();
                    }
                    window.dispatchEvent(new Event("egg-signout"));
                  } catch {
                    M("Could not sign out. Please retry.");
                  }
                }}
              >
                Sign out
              </button>
            )}
            {!privateView && (
              <button onClick={() => window.print()}>Print / PDF</button>
            )}
            <span>
              {privateView
                ? "Private snapshot · No orders"
                : "Fictional securities. Paper trading only."}
            </span>
            <button onClick={() => window.scrollTo(0, 0)}>Back to top ↑</button>
          </footer>
        </main>
        {drawer && (
          <Detail
            key={drawer.id}
            step={(delta) => {
              const a = rows.indexOf(drawer);
              if (a >= 0) open(rows[(a + delta + rows.length) % rows.length]);
            }}
            row={drawer}
            bookmark={paper.note(drawer)}
            lab={L}
            close={() => D(null)}
            act={act}
            busy={busy}
            message={message}
          />
        )}
      </div>
    </>
  );
}

function Detail({
  step,
  row: r,
  bookmark,
  lab: L,
  close,
  act,
  busy,
  message,
}: {
  row: Row;
  step: (delta: number) => void;
  bookmark: React.ReactNode;
  lab: Lab;
  close: () => void;
  act: (a: string, p: object) => void;
  busy: boolean;
  message: string;
}) {
  const [focus, setFocus] = useState(false);
  const archived = !!r.savedDate || !r.bars;
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (
        archived ||
        !e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        step(e.key === "ArrowDown" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [archived, step]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="overlay" onClick={close}>
      <div
        className={focus ? "drawer focus" : "drawer"}
        role="dialog"
        aria-modal="true"
        aria-label="Assessment"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="line top">
          <small>
            {archived ? "Archived assessment" : "Research note"} ·{" "}
            {date(r.savedDate ?? L.dates[r.asof])} · Mock data
          </small>
          <button onClick={() => setFocus(!focus)}>
            {focus ? "Full view" : "Focus"}
          </button>
          {!archived && (
            <button
              onClick={() =>
                document.getElementById("decision")?.scrollIntoView()
              }
            >
              Decision
            </button>
          )}
          {!archived && bookmark}
          <button autoFocus aria-label="Close" onClick={close}>
            <Icon n={11} />
          </button>
        </div>
        {!archived && !focus && (
          <div className="line turn">
            <button onClick={() => step(-1)} title="Alt + Up">
              ← Previous
            </button>
            <button onClick={() => window.print()}>Print / PDF</button>
            <button onClick={() => step(1)} title="Alt + Down">
              Next article →
            </button>
          </div>
        )}
        <Feature r={r} l={L} act={act} archived={archived} busy={busy} />
        {!archived && (
          <Plot
            price
            values={r.bars.map((b) => b[3])}
            dates={L.dates.slice(-30)}
          />
        )}
        {r.signals && (
          <details>
            <summary>
              Research checks · {r.signals.length} of {L.methods.length} matched
            </summary>
            <p>
              Sector {pc(r.sectorReturn)} ·{" "}
              {r.kind === "ETF"
                ? "Synthetic fund weights"
                : "Mock results " + r.reportAge + " sessions ago"}
            </p>
            {L.methods.map((m) => (
              <div className="method" key={m.key}>
                <b>
                  {r.signals.includes(m.key) ? "Matched" : "—"} · {m.name}
                </b>
                <small>{m.rule}</small>
                {r.signals.includes(m.key) && <p>{m.challenge}</p>}
              </div>
            ))}
          </details>
        )}
        {!archived &&
          (demo ? (
            <p>Local AI is available in the desktop installation only.</p>
          ) : (
            <LocalReview lab={L} row={r} />
          ))}
        {r.issues.length > 0 && (
          <div className="notice">{r.issues.join(" · ")}</div>
        )}
        {r.binding && (
          <>
            <h2>Risk review</h2>
            <p>
              Next unit limited by {r.binding.join(", ")}.{" "}
              {r.cluster.length
                ? "Overlapping positions: " + r.cluster.join(", ")
                : "No overlapping open positions."}
            </p>
            {r.age > 5 && (
              <p>
                No recent event catalyst. The simulated risk allowance is
                halved.
              </p>
            )}
            {(r.sales < 0 || r.margin < 0) && (
              <p>
                Weak financials halve the simulated risk allowance.
                Participation may still reverse.
              </p>
            )}
            {r.age <= 1 && (
              <p>
                Recent event. Maximum simulated risk reduced by one quarter.
              </p>
            )}
          </>
        )}
        <h2>Scenarios</h2>
        <div className="pair">
          <span>Continuation target</span>
          <b>{cash(r.target)}</b>
        </div>
        <div className="pair">
          <span>Sideways · time exit</span>
          <b>{date(r.expires)}</b>
        </div>
        <div className="pair">
          <span>Price invalidation</span>
          <b>{cash(r.stop)}</b>
        </div>
        <div className="pair">
          <span>Adverse gap estimate</span>
          <b>{cash(r.stress)}</b>
        </div>
        <p>
          Reassess if the report is withdrawn. No probabilities assigned. A gap
          can exceed the stress estimate.
        </p>
        {r.q > 0 && (
          <>
            <h2>Paper plan · {r.q} units maximum</h2>
            <Stats
              pairs={[
                ["Capital incl. entry cost", cash(r.debit)],
                ["Net at target", cash(r.gain)],
                ["Costs at target", cash(r.fees)],
                ["Planned loss", cash(r.loss)],
                ["Stress loss", cash(r.stressLoss)],
                ["Remaining risk before entry", cash(r.headroom)],
              ]}
            />
            <small>
              Simulated close fill · Five-session horizon · Fictional costs
            </small>
          </>
        )}
        {archived ? (
          <>
            <h2>Original record</h2>
            <p>
              {r.id} · {r.mode} ·{" "}
              {r.outcome == null
                ? "Outcome pending at snapshot"
                : "Five-session price change " + pc(r.outcome)}
            </p>
          </>
        ) : (
          <Decision l={L} r={r} act={act} busy={busy} message={message} />
        )}
      </div>
    </div>
  );
}
if (typeof document !== "undefined")
  void mount(document.getElementById("root")!);

export { api, pc, cash, change, Stats };

type KiteRow = AccountRow;
type Snapshot = PortfolioSnapshot;
function KitePanel({ token }: { token: string }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState(
    location.hash === "#kite-error"
      ? "Kite sign-in was cancelled or failed. Check the app details and retry."
      : "",
  );
  useEffect(() => {
    if (demo && location.hostname !== "egg0503.vercel.app") return;
    history.replaceState(null, "", "/#kite");
    let active = true;
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("egg-private")
        : null;
    if (channel)
      channel.onmessage = () => {
        active = false;
        setBusy(false);
        setSnapshot(null);
        setMessage("Signed out in another tab.");
      };
    api("kite/view", token)
      .then((v) => {
        if (active) setSnapshot(v);
      })
      .catch((e) => {
        if (active) setMessage(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
      channel?.close();
    };
  }, [token]);
  useEffect(() => {
    if (!snapshot) return;
    const id = setTimeout(() => {
      setSnapshot(null);
      setMessage("Snapshot expired. Sign in again to refresh.");
    }, snapshot.remaining * 1000);
    return () => clearTimeout(id);
  }, [snapshot]);
  if (location.hostname !== (demo ? "egg0503.vercel.app" : "127.0.0.1"))
    return null;
  function table(title: string, rows: KiteRow[]) {
    return (
      <>
        <h3>
          {title} · {rows.length}
        </h3>
        {!rows.length && <p>None reported.</p>}
        {rows.map((r, i) => (
          <p key={i}>
            <strong>{r.symbol}</strong> · {r.venue} · {r.product} · Qty{" "}
            {r.quantity}
            {r.pending !== undefined && <> · T+1 {r.pending}</>} · Average ₹
            {r.average.toLocaleString("en-IN", { maximumFractionDigits: 4 })}
          </p>
        ))}
      </>
    );
  }
  return (
    <article className="kite-private">
      <h2>Zerodha Kite · Personal</h2>
      <p>
        Private portfolio · Free plan. Separate from the paper ledger. No live
        feed, price history or orders.
      </p>
      {message && <p role="alert">{message}</p>}
      {snapshot ? (
        <>
          <p>
            Retrieved {snapshot.asOf}. Prices can be delayed. Session lasts up
            to 30 minutes.
          </p>
          {demo && (
            <button
              className="link"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setMessage("");
                try {
                  const next = await api("kite/view", token);
                  setSnapshot(next);
                  if (!next) setMessage("Session expired. Sign in again.");
                } catch (e) {
                  setSnapshot(null);
                  setMessage((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Refresh snapshot ↻
            </button>
          )}
          {demo ? (
            <Intelligence s={snapshot} />
          ) : (
            <PortfolioRead snapshot={snapshot} />
          )}
          <details>
            <summary>
              Source records · {snapshot.holdings.length} holdings ·{" "}
              {snapshot.positions.length} open net positions
            </summary>
            {table("Holdings", snapshot.holdings)}
            {table("Open net positions", snapshot.positions)}
          </details>
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api("kite/clear", token);
                setSnapshot(null);
                if (demo) window.dispatchEvent(new Event("egg-signout"));
                if (typeof BroadcastChannel !== "undefined") {
                  const c = new BroadcastChannel("egg-private");
                  c.postMessage("clear");
                  c.close();
                }
                setMessage("Snapshot cleared on this device.");
              } catch {
                setMessage("Could not clear the snapshot. Retry.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {demo ? "Sign out of Golden Egg" : "Clear snapshot"}
          </button>
        </>
      ) : demo ? (
        <button
          className="dark"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const { url } = await api("kite/start", token);
              if (new URL(url).origin !== "https://kite.zerodha.com")
                throw Error("Unexpected sign-in address.");
              location.assign(url);
            } catch (error) {
              setMessage((error as Error).message);
              setBusy(false);
            }
          }}
        >
          Sign in with Zerodha
        </button>
      ) : (
        <form
          autoComplete="off"
          method="post"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fields = new FormData(form);
            form.reset();
            setBusy(true);
            try {
              const { url } = await api("kite/start", token, {
                key: fields.get("key"),
                secret: fields.get("secret"),
              });
              if (new URL(url).origin !== "https://kite.zerodha.com")
                throw Error("Unexpected login address.");
              location.assign(url);
            } catch (error) {
              setMessage((error as Error).message);
              setBusy(false);
            }
          }}
        >
          <p>
            Register a Personal app at{" "}
            <a
              href="https://developers.kite.trade/"
              target="_blank"
              rel="noreferrer"
            >
              Kite Developers
            </a>
            . Set its redirect URL to{" "}
            <strong style={{ overflowWrap: "anywhere" }}>
              {location.origin}/kite/callback
            </strong>
            .
          </p>
          <p>
            Enter the app credentials here. Sign in to Kite on the next page
            within five minutes. Golden Egg keeps no credentials on disk.
          </p>
          <div className="fields">
            {["key", "secret"].map((n) => (
              <label key={n}>
                API {n}
                <input
                  name={n}
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  type="password"
                />
              </label>
            ))}
          </div>
          <button className="dark" disabled={busy}>
            Continue to Kite
          </button>
        </form>
      )}
    </article>
  );
}

function PortfolioRead({ snapshot }: { snapshot: Snapshot }) {
  const [move, setMove] = useState(-10);
  const { total, ranked, pending, overlaps, short, long, issue } = analyse(
    snapshot.holdings,
    snapshot.positions,
  );
  const first = ranked[0];
  return (
    <section className="cost-review">
      <span className="eyebrow">01 / Ownership</span>
      {total ? (
        <>
          <h2>
            {ranked.length === 1
              ? "One holding accounts for all reported cost."
              : first.symbol +
                " accounts for " +
                ((100 * first.cost) / total).toFixed(1) +
                "% of reported cost."}
          </h2>
          <Stats
            pairs={[
              ["Holdings at cost", cash(total)],
              ["Largest holding", first.symbol],
              ["Open long / short", long + " / " + short],
            ]}
          />
          <p>
            Each weight uses quantity × average acquisition price. Cash, pending
            deliveries and open positions are excluded. A single fund can hold
            many underlying securities.
          </p>
          {ranked.map((r) => (
            <div className="cost-line" key={r.id}>
              <span>
                {r.symbol} · {r.venue}
              </span>
              <span>{cash(r.cost)}</span>
              <strong>{((r.cost * 100) / total).toFixed(1)}%</strong>
              <div aria-hidden="true">
                <i style={{ width: (r.cost * 100) / total + "%" }} />
              </div>
            </div>
          ))}
          <div className="cost-case">
            <span className="eyebrow">02 / What if</span>
            <h3>
              {first.symbol} at{" "}
              {move === 0
                ? "average cost"
                : Math.abs(move) +
                  "% " +
                  (move < 0 ? "below" : "above") +
                  " average cost"}
            </h3>
            <label>
              Price change from cost · {move > 0 ? "+" : ""}
              {move}%
              <input
                type="range"
                min="-50"
                max="50"
                step="1"
                value={move}
                onChange={(e) => setMove(Number(e.target.value))}
              />
            </label>
            <p aria-live="polite">
              At {cash(Math.round(first.average * (100 + move)))} per unit, the
              difference from cost would be{" "}
              <strong>{cash(Math.round((first.cost * move) / 100))}</strong>, or{" "}
              {((first.cost * move) / total).toFixed(2)}% of all reported
              holding cost.
            </p>
            <small>
              Illustration only. All other holdings stay at cost. No live
              prices, fees or taxes are included.
            </small>
          </div>
        </>
      ) : (
        <p>
          {issue
            ? "Cost analysis paused. Check duplicate rows, quantities and average prices against Kite."
            : "No positive holding quantities available for cost analysis."}
        </p>
      )}
      <div className="cost-case">
        <h3>Snapshot checks</h3>
        <p>
          {snapshot.holdings.length} holding rows · {pending} with pending
          delivery · {overlaps} with a matching open position symbol.
        </p>
        <p>
          Holdings and net positions are counted separately to avoid double
          counting.{" "}
          {overlaps > 0 &&
            "Check matching symbols against Kite before interpreting exposure."}
        </p>
      </div>
    </section>
  );
}
