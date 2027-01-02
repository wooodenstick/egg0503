import React, { useState } from "react";
import { readPrices, type Bar } from "./market";
import {
  describe,
  aligned,
  median,
  compareWindows,
  correlation,
  capacity,
  type Security,
} from "./studies";
import type { Book, PortfolioSnapshot } from "./portfolio";
import { istDay } from "./Journal";
import { Statement } from "./Statement";
import { marketRequest } from "./kiteRead";
import { RuleLab } from "./RuleLab";
const fmt = (x: number | null, d = 2) =>
  x == null ? "—" : x.toLocaleString("en-IN", { maximumFractionDigits: d });
const pct = (n: number | null) =>
  n == null ? "—" : (n > 0 ? "+" : "") + fmt(n) + "%";
function curve(b: Bar[]) {
  const bars = b.slice(-90),
    prices = bars.map((x) => x.close),
    min = Math.min(...prices),
    max = Math.max(...prices),
    vol = Math.max(...bars.map((x) => x.volume));
  const x = (i: number) => 5 + (i * 710) / (bars.length - 1);
  return (
    <figure>
      <svg
        role="img"
        aria-label="Closing price above traded volume, latest 90 observations at most"
        viewBox="0 0 720 200"
      >
        <polyline
          points={prices
            .map(
              (v, i) =>
                x(i) + "," + (125 - (118 * (v - min)) / (max - min || 1)),
            )
            .join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        {bars.map((v, i) => (
          <line
            key={v.date}
            x1={x(i)}
            x2={x(i)}
            y1={195}
            y2={195 - (46 * v.volume) / vol}
            stroke="currentColor"
            strokeWidth="3"
          >
            <title>{v.date + " · " + v.close + " · " + v.volume}</title>
          </line>
        ))}
      </svg>
      <small>
        Close and volume · {bars[0].date} to {bars.at(-1)!.date} · closing range{" "}
        {fmt(min)}–{fmt(max)}
      </small>
    </figure>
  );
}
function Evidence({ stock, base }: { stock: Security; base?: Security }) {
  const b = stock.bars,
    d = describe(b);
  const [event, setEvent] = useState("");
  const before = b.filter((x) => x.date < event).at(-1),
    after = b.find((x) => x.date > event);
  const compare = (bars: Bar[]) => {
    const x = bars.find((v) => v.date === before?.date),
      y = bars.find((v) => v.date === after?.date);
    return x && y ? 100 * (y.close / x.close - 1) : null;
  };
  const benchmark = base && compare(base.bars);
  const items = [
    [
      "1 / 5 / 20 / 60 sessions",
      [d.day, d.week, d.month, d.quarter].map(pct).join(" / "),
    ],
    ["Opening gap", pct(d.gap)],
    ["Volume vs prior median", fmt(d.volume) + "×"],
    [
      "20 / 50 / 200 mean",
      [d.ma20, d.ma50, d.ma200].map((v) => fmt(v)).join(" / "),
    ],
    ["RSI · Wilder 14", fmt(d.rsi)],
    ["MACD / signal", fmt(d.macd) + " / " + fmt(d.signal)],
    ["ATR · Wilder 14", fmt(d.atr)],
    [
      "True range / prior median",
      d.rangeRatio == null ? "—" : fmt(d.rangeRatio) + "×",
    ],
    ["Previous 20 · low to high", fmt(d.floor) + " – " + fmt(d.ceiling)],
    ["From 252-session closing high", pct(d.drawdown)],
    ["Median close × volume · 20", fmt(d.turnover, 0)],
    [
      "20-session correlation to reference",
      fmt(base ? correlation(b, base.bars) : null),
    ],
  ];
  return (
    <>
      <small>
        {stock.origin} · {b.length} rows · {d.date}
      </small>
      <h2>
        {stock.symbol} · {fmt(d.price)}
      </h2>
      <p>
        {d.pattern} ·{" "}
        {d.price > d.ma20 ? "Above" : d.price < d.ma20 ? "Below" : "At"} the
        20-session mean.{" "}
        {d.gaps > 0
          ? d.gaps +
            " gaps over five calendar days. Check for suspensions or missing history."
          : ""}
      </p>
      {curve(b)}
      <dl className="metrics">
        {items.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        {d.pattern === "Breakout"
          ? "Test whether participation persists. A return below the prior range high weakens the breakout case."
          : d.pattern === "Failed breakout"
            ? "Check for a temporary liquidity spike. A sustained close above the prior high would challenge the failure case."
            : "Compare the move with sector peers. A sector-wide move weakens a company-specific explanation."}{" "}
        Check splits, dividends and turnover before interpreting the change.
      </p>
      <details>
        <summary>Measure an event reaction</summary>
        <label>
          Verified event date
          <input
            type="date"
            max={istDay()}
            value={event}
            onChange={(e) => setEvent(e.target.value)}
          />
        </label>
        {event && (
          <p>
            {before &&
            after &&
            Date.parse(after.date) - Date.parse(before.date) <= 7 * 86400000
              ? before.date +
                " to " +
                after.date +
                " · " +
                pct(compare(b)) +
                (benchmark != null
                  ? " versus " +
                    pct(benchmark) +
                    " for " +
                    base?.symbol +
                    " · spread " +
                    fmt(compare(b)! - benchmark) +
                    " pp"
                  : " · no comparable reference")
              : "No complete window."}
          </p>
        )}
        <p>
          Uses the nearest closing observations strictly before and after the
          date. Check concurrent events before attributing a cause.
        </p>
      </details>
      <details>
        <summary>Reading the measures</summary>
        <p>
          Price means are simple. MACD uses 12 and 26 session exponential
          averages with a 9-period signal, seeded with the simple average.
          Volume and true range compare against 20 prior observations.
          Correlation uses 20 aligned daily returns. Close × volume is only a
          turnover proxy. A dash means missing inputs, no variation or
          insufficient history. The application cannot verify file adjustments,
          exchange calendars or liquidity.
        </p>
      </details>
      {stock.origin === "Local CSV" && <Trial b={b} />}
    </>
  );
}
function Trial({ b }: { b: Bar[] }) {
  const [cost, setCost] = useState(""),
    [rule, choose] = useState("Momentum");
  const trial =
    cost.trim() && +cost >= 0 && +cost < 10000 && b.length >= 60
      ? compareWindows(b, +cost, rule)
      : null;
  return (
    <details>
      <summary>Historical comparison · licensed files only</summary>
      <p>
        Exploratory study. Use only history licensed for testing. The final 30%
        is a later comparison window. Repeated inspection makes it unsuitable as
        a blind test.
      </p>
      <div className="pair">
        <label>
          Research question
          <select value={rule} onChange={(e) => choose(e.target.value)}>
            <option>Momentum</option>
            {b[0].high != null && (
              <>
                <option>Breakout</option>
                <option>Failed breakout</option>
              </>
            )}
          </select>
        </label>
        <label>
          Round-trip costs and slippage · bps
          <input
            type="number"
            min="0"
            max="9999"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </label>
      </div>
      <p>
        {rule === "Momentum"
          ? "Close above both five and twenty sessions ago."
          : rule === "Breakout"
            ? "Close above the prior twenty highs with volume above the prior median."
            : "High above the previous twenty highs and close back below that level."}{" "}
        Measure the next open to the fifth close, long direction. No overlapping
        positions or outcomes across the split.
      </p>
      {trial ? (
        <>
          <p>
            Later window from {trial.split}. Baseline takes every eligible
            five-session window in sequence.
          </p>
          {[trial.early, trial.late, trial.baseline].map((x, i) => (
            <p key={i}>
              <b>{["Earlier", "Later", "Later baseline"][i]}</b> · {x.n} windows
              · {x.positive} positive · mean {pct(x.avg)} · exit-only drawdown{" "}
              {pct(x.draw)}
            </p>
          ))}
          <p>
            Single security, assumed fills. Ignores intratrade losses,
            survivorship and market impact beyond entered costs. No news
            attribution, prediction or method approval.
          </p>
        </>
      ) : (
        <p>Enter costs and supply at least 60 complete sessions.</p>
      )}
    </details>
  );
}
function Limits() {
  const [result, set] = useState("");
  const fields = [
    "Entry price",
    "Exit threshold",
    "Stressed exit after a gap",
    "Round-trip cost per share",
    "Original loss budget",
    "Loss already realised",
    "Available cash",
    "Remaining portfolio loss capacity",
    "Remaining group loss capacity",
    "Liquidity limit in shares",
  ];
  return (
    <details>
      <summary>Independent risk check</summary>
      <p>
        Long exposure only. Use verified rupee values and your own approved
        limits. Account for open positions and correlated exposure first.
        Include slippage and fees. A gap can exceed the stress assumption.
      </p>
      <form
        onChange={() => set("")}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          try {
            const v = fields.map((_, i) =>
                Number(data.get(String(i))),
              ) as Parameters<typeof capacity>,
              x = capacity(...v);
            set(
              "Scenario ceiling · " +
                x.units +
                " shares · stressed loss ₹" +
                fmt(x.loss) +
                " · constrained by " +
                x.binding +
                ". This is a limit calculation only.",
            );
          } catch {
            set(
              "Check your inputs. A stressed exit cannot exceed the threshold, which must be below entry.",
            );
          }
        }}
      >
        <div className="pair">
          {fields.map((k, i) => (
            <label key={k}>
              {k}
              <input
                name={String(i)}
                type="number"
                required
                min="0"
                step={i === 9 ? 1 : 0.01}
              />
            </label>
          ))}
        </div>
        <button>Check limits</button>
        <p role="status">{result}</p>
      </form>
    </details>
  );
}
function Snapshot({ s, book }: { s?: PortfolioSnapshot; book?: Book }) {
  const candidates = (s?.holdings ?? []).filter((x) => x.quantity > 0);
  const rows = candidates
    .flatMap((h) =>
      h.last && h.previousClose
        ? [
            {
              ...h,
              move: 100 * (h.last / h.previousClose - 1),
              change: h.quantity * (h.last - h.previousClose),
            },
          ]
        : [],
    )
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  if (!rows.length)
    return (
      <p>
        No comparable Kite holdings. Research files still work independently.
      </p>
    );
  const middle = median(rows.map((x) => x.move));
  return (
    <section>
      <h3>Inside your holdings</h3>
      <p>
        {rows.length} of {candidates.length} holdings comparable ·{" "}
        {rows.filter((x) => x.move > 0).length} advancing ·{" "}
        {rows.filter((x) => x.move < 0).length} declining. Median change{" "}
        {pct(middle)}. Ranked by absolute change at the reported quantities,
        excluding cash flows, fees and net positions. These are snapshot
        differences from the previous close, not booked profit.
      </p>
      {rows.map((x, i) => (
        <div key={i} className="tickerline">
          <b>
            {x.symbol} · {x.venue}{" "}
            {book?.watch?.includes(x.symbol) && " / watched"}
          </b>
          <span>
            {pct(x.move)} · {fmt(x.move - middle)} pp vs median
          </span>
          <span>
            ₹{fmt(x.change)} {Math.abs(x.move) >= 3 && " · review"}
          </span>
        </div>
      ))}
      <p>
        Check corporate actions and sector peers before investigating a
        stock-specific cause. A 3% move triggers a review only.
      </p>
    </section>
  );
}
export function Research({
  stocks,
  update,
  s,
  book,
}: {
  stocks: Security[];
  update: (v: Security[]) => void;
  s?: PortfolioSnapshot;
  book?: Book;
}) {
  const [selected, pick] = useState(""),
    [reference, choose] = useState(""),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  const stock = stocks.find((x) => x.symbol === selected) ?? stocks[0];
  const base = stocks.find((x) => x.symbol === reference);
  const eligible = stocks.filter(
    (x) => x !== base && aligned(x.bars, (base ?? stock).bars),
  );
  const rows = eligible
    .map((x) => ({ ...describe(x.bars), x }))
    .sort((a, b) => b.month - a.month);
  const sectors = [...new Set(rows.map((r) => r.x.sector).filter(Boolean))];
  const names = [
    ...new Set([
      ...(book?.watch ?? []),
      ...(s?.holdings
        .filter((x) => x.venue === "NSE" && x.quantity > 0)
        .map((x) => x.symbol) ?? []),
    ]),
  ];
  const symbols = names
    .filter((x) => /^[A-Z0-9&-]{1,24}$/.test(x))
    .slice(0, 40);
  const [status, report] = useState("");
  const [snapshot, quotes] = useState<{
    checked: string;
    rows: {
      symbol: string;
      last: number;
      previous: number;
      volume: number | null;
      stamp: string | null;
    }[];
  }>();
  const controller = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => controller.current?.abort(), []);
  const cutoff = () =>
    new Date(Date.now() + 19800000 - 86400000).toISOString().slice(0, 10);
  async function scan(history: boolean) {
    const cancel = new AbortController();
    controller.current = cancel;
    const next = stocks.slice(),
      missing: string[] = [];
    let added = 0;
    wait(true);
    report("Checking NSE symbols…");
    try {
      if (!history) {
        quotes(undefined);
        const result = await marketRequest(
          { action: "quotes", symbols },
          cancel.signal,
        );
        quotes(result);
        const absent = symbols.filter(
          (y) => !result.rows.some((x: { symbol: string }) => x.symbol === y),
        );
        report(
          result.rows.length +
            " of " +
            symbols.length +
            " quotes received." +
            (absent.length ? " Missing · " + absent.join(", ") : ""),
        );
        return;
      }
      for (const symbol of symbols) {
        if (next.some((x) => x.symbol === symbol) || next.length >= 40)
          continue;
        report("Reading " + symbol + " · " + added + " added");
        const result = await marketRequest(
          { action: "history", symbol },
          cancel.signal,
        );
        if (cancel.signal.aborted) break;
        try {
          const { bars } = readPrices(
            "date,open,high,low,close,volume\n" + result.bars.join("\n"),
            cutoff(),
          );
          if (
            Date.parse(cutoff()) - Date.parse(bars.at(-1)!.date) >
            5 * 86400000
          )
            throw Error();
          next.push({ symbol, sector: "", origin: "Kite NSE", bars });
          update([...next]);
          added++;
        } catch {
          missing.push(symbol);
        }
      }
      report(
        added +
          " series added · " +
          (symbols.length - added - missing.length) +
          " skipped or already loaded." +
          (missing.length
            ? " Unavailable or incomplete · " + missing.join(", ")
            : ""),
      );
    } catch (e) {
      report(
        (cancel.signal.aborted
          ? "Stopped."
          : e instanceof Error
            ? e.message
            : "Read failed.") + " Loaded series remain available.",
      );
    } finally {
      controller.current = null;
      wait(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget,
      data = new FormData(f),
      symbol = String(data.get("symbol")).trim().toUpperCase(),
      sector = String(data.get("sector")).trim().toUpperCase(),
      file = data.get("series") as File;
    wait(true);
    say("");
    try {
      if (
        !/^[A-Z0-9&.-]{1,30}$/.test(symbol) ||
        stocks.length >= 40 ||
        stocks.some((x) => x.symbol === symbol)
      ) {
        say(
          "Use a distinct symbol. Remove an earlier series before replacing it. Limit 40 series.",
        );
        return;
      }
      let text = "";
      if (file.size) {
        if (file.size > 1500000) throw Error();
        text = await file.text();
      } else if (s?.historyEnabled) {
        const res = await marketRequest({ action: "history", symbol });
        text = "date,open,high,low,close,volume\n" + res.bars.join("\n");
      } else throw Error();
      const cut = new Date(Date.now() + 19800000 - 86400000)
        .toISOString()
        .slice(0, 10);
      const { bars } = readPrices(text, cut);
      update([
        ...stocks,
        { symbol, sector, bars, origin: file.size ? "Local CSV" : "Kite NSE" },
      ]);
      pick(symbol);
      f.reset();
    } catch {
      say(
        "Series unavailable. Verify access, dates, OHLC bounds and positive volume. Exclude today’s session.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className="folio">
      <small>Research / On demand</small>
      <h2>Read the tape</h2>
      <Snapshot {...{ s, book }} />
      <details open={!!s?.historyEnabled}>
        <summary>
          NSE watchlist · {symbols.length} of {names.length} symbols
        </summary>
        <p>
          Notebook symbols first, followed by positive NSE holdings. Up to 40
          distinct names. Check tickers against Kite before use. During the
          experiment, run one scan on one device at a time.
        </p>
        <p>
          {symbols.join(" · ") || "Add symbols in Notebook to prepare a scan."}
        </p>
        {s?.historyEnabled ? (
          <>
            <button
              disabled={busy || !symbols.length}
              onClick={() => scan(false)}
            >
              Read current quotes
            </button>
            <button
              disabled={busy || !symbols.length}
              onClick={() => scan(true)}
            >
              Load missing daily history
            </button>
            {busy && controller.current && (
              <button onClick={() => controller.current?.abort()}>
                Stop scan
              </button>
            )}
            <p>
              Quotes are snapshots. Daily history excludes today and stays in
              this tab. Remove a series to request it again. For sector
              comparisons, add securities individually with sector names.
            </p>
          </>
        ) : (
          <p>
            Preview only. Paid market access is off. No quote or history request
            has been sent from this control.
          </p>
        )}
        <p role="status">{status}</p>
        {snapshot && (
          <>
            <small>
              Retrieved{" "}
              {new Date(snapshot.checked).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}{" "}
              IST · check exchange times for stale prices
            </small>
            {snapshot.rows.map((x) => (
              <div className="tickerline" key={x.symbol}>
                <b>
                  {x.symbol} · ₹{fmt(x.last)}
                </b>
                <span>
                  {pct(100 * (x.last / x.previous - 1))} · volume{" "}
                  {fmt(x.volume, 0)}
                </span>
                <span>{x.stamp ?? "Time unavailable"}</span>
              </div>
            ))}
          </>
        )}
      </details>
      <p>
        Compare your own basket of securities. Each series stays in this tab
        until removed or reloaded. Use matching venues, price adjustments and
        session calendars.
      </p>
      <details open={!stocks.length}>
        <summary>Add a security or benchmark</summary>
        <p>
          {s?.historyEnabled
            ? "Leave the file blank to request completed NSE sessions from Kite."
            : "Kite history is off. Use a licensed file for now."}{" "}
          Supply at least 22 completed daily sessions, oldest first. Use ISO
          dates and the header date,open,high,low,close,volume or
          date,open,close,volume. High and low are needed for range studies.
          Exclude the current Indian day.
        </p>
        <form onSubmit={submit}>
          <div className="pair">
            <label>
              Symbol
              <input name="symbol" required list="symbols" maxLength={30} />
            </label>
            <datalist id="symbols">
              {[
                ...new Set([
                  ...(book?.watch ?? []),
                  ...(s?.holdings.map((x) => x.symbol) ?? []),
                ]),
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </datalist>
            <label>
              Sector · optional
              <input name="sector" maxLength={32} />
            </label>
            <label>
              Local CSV
              <input
                name="series"
                type="file"
                accept=".csv"
                required={!s?.historyEnabled}
              />
            </label>
          </div>
          <button disabled={busy}>{busy ? "Checking…" : "Add series"}</button>
        </form>
        <p role="status">{message}</p>
      </details>
      <Limits />
      {base && (
        <RuleLab
          key={JSON.stringify([base.symbol, stocks.map((x) => x.symbol)])}
          histories={Object.fromEntries(
            stocks.filter((x) => x !== base).map((x) => [x.symbol, x.bars]),
          )}
          benchmark={base.bars}
          sample={"Owner-selected research basket · benchmark " + base.symbol}
        />
      )}
      <Statement />
      {stock && (
        <>
          <div className="pair">
            {[false, true].map((ref) => (
              <label key={String(ref)}>
                {ref ? "Reference" : "Study"}
                <select
                  value={ref ? reference : stock.symbol}
                  onChange={(e) => (ref ? choose : pick)(e.target.value)}
                >
                  {ref && <option value="">None</option>}
                  {stocks.map((x) => (
                    <option key={x.symbol}>{x.symbol}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button
            disabled={busy}
            onClick={() => {
              update(stocks.filter((x) => x !== stock));
              pick("");
              if (stock === base) choose("");
            }}
          >
            Remove {stock.symbol}
          </button>
          <h3>Participation</h3>
          <p>
            {rows.length} of {stocks.length - (base ? 1 : 0)} securities align
            across the last 21 observations.{" "}
            {rows.filter((x) => x.day > 0).length} advancing ·{" "}
            {rows.filter((x) => x.day < 0).length} declining ·{" "}
            {rows.filter((x) => x.price > x.ma20).length} above the 20-session
            mean.{" "}
            {rows.length
              ? "Median 20-session return " +
                pct(median(rows.map((r) => r.month))) +
                "."
              : ""}{" "}
            This sample represents only the selected basket.
          </p>
          {rows.map((x) => (
            <div className="tickerline" key={x.x.symbol}>
              <button onClick={() => pick(x.x.symbol)}>{x.x.symbol}</button>
              <span>
                {pct(x.month)} · 20 sessions{" "}
                {base &&
                  " / " +
                    fmt(x.month - describe(base.bars).month) +
                    " pp vs " +
                    base.symbol}
              </span>
              <span>
                {x.pattern} · {fmt(x.volume)}× volume
              </span>
            </div>
          ))}
          {sectors.map((sector) => {
            const list = rows.filter((x) => x.x.sector === sector);
            return (
              <p key={sector}>
                {sector} · {list.length} names · median 5 sessions{" "}
                {pct(median(list.map((v) => v.week)))} · 20 sessions{" "}
                {pct(median(list.map((v) => v.month)))}
              </p>
            );
          })}
          <Evidence
            key={stock.symbol}
            stock={stock}
            base={base === stock ? undefined : base}
          />
        </>
      )}
    </section>
  );
}
