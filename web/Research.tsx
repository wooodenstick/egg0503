import { useState, useEffect } from "react";
import { api, cash, pc, change, Stats } from "./main";
import type { Lab, Row } from "./main";

export type Method = {
  key: string;
  name: string;
  family: string;
  rule: string;
  challenge: string;
};
type Result = {
  method: string;
  trades: number;
  net: number;
  gross: number;
  costs: number;
  returnPct: number;
  benchmark: number;
  excess: number;
  win: number | null;
  expectancy: number | null;
  profitFactor: number | null;
  sharpe: number | null;
  drawdown: number;
  missed: number;
  start: string;
  end: string;
};
type Trial = {
  training: Result;
  validation: Result;
  test: Result & {
    curve: number[];
    fills: {
      symbol: string;
      start: string;
      end: string;
      entry: number;
      exit: number;
      q: number;
      pnl: number;
      reason: string;
    }[];
  };
};
type Report = {
  record: number;
  revision: number;
  limits: Record<string, number>;
  code: string;
  rules: Method[];
  asof: string;
  slip: number;
  trials: Trial[];
  folds: (Result & { selectedThrough: string })[];
};
type Note = {
  model: string;
  digest: string;
  snapshot: string;
  source: string;
  fact: string;
  argument: string;
  question: string;
  seconds: number;
};

export function LocalReview({ lab, row }: { lab: Lab; row: Row }) {
  const [note, N] = useState<Note>(),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const [question, ask] = useState("");
  const unavailable = ["Incomplete", "Stale"].includes(lab.mode);
  async function request() {
    B(true);
    E("");
    try {
      const x: Note = await api("review/" + row.symbol, lab.token, {
        revision: lab.revision,
        question,
      });
      if (x.snapshot !== row.id) throw Error("Snapshot mismatch.");
      N(x);
    } catch (e) {
      E((e as Error).message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="ai-box">
      <div className="line">
        <h3>Local AI review</h3>
        <small>Offline · advisory only</small>
      </div>
      {note ? (
        <>
          <p>
            <b>{note.source} selected for review</b>
          </p>
          <p>{note.fact}</p>
          <p>{note.argument}</p>
          <strong>{note.question}</strong>
          <small>
            {note.model} · {note.seconds}s initial run ·{" "}
            {note.digest.slice(0, 10)}
          </small>
          <button onClick={() => N(undefined)}>Ask another question</button>
        </>
      ) : (
        <>
          <p>
            Qwen selects one of three objections. Only the original evidence and
            a predefined follow-up are shown. The model cannot change the plan.
          </p>
          <label>
            What should the reviewer challenge?
            <input
              type="text"
              value={question}
              onChange={(e) => ask(e.target.value)}
              maxLength={240}
              placeholder="Could low volume explain this move?"
            />
          </label>
          <button onClick={request} disabled={busy || unavailable}>
            {busy
              ? "Reviewing locally…"
              : unavailable
                ? "Evidence unavailable"
                : "Prioritise an objection"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function Research({ lab: L }: { lab: Lab }) {
  const [saved, save] = useState<
    { id: number; asof: string; slip: string; revision: number }[]
  >([]);
  const [report, R] = useState<Report>(),
    [selected, S] = useState("union"),
    [slip, C] = useState(0),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  useEffect(() => {
    api("backtests")
      .then(save)
      .catch((e) => E(e.message));
  }, [report?.record]);
  async function load(id: string) {
    if (!id) {
      R(undefined);
      return;
    }
    B(true);
    E("");
    try {
      const result = await api("backtests/" + id);
      R(result);
      C(result.slip);
    } catch (e) {
      E((e as Error).message);
    } finally {
      B(false);
    }
  }
  const name = (key: string) =>
    L.methods.find((x) => x.key === key)?.name ??
    (key === "cash" ? "Cash" : "All methods");
  const focus = report?.trials.find((x) => x.test.method === selected)?.test;
  async function run() {
    B(true);
    E("");
    try {
      R(
        await api("backtest", L.token, {
          revision: L.revision,
          slippage: slip,
        }),
      );
    } catch (e) {
      E((e as Error).message);
    } finally {
      B(false);
    }
  }
  return (
    <>
      <div className="line">
        <h2>Method comparison</h2>
        <span className="tag">Simulated · v2</span>
      </div>
      <p>
        Each new run uses a separate ₹10 lakh paper ledger per method and the
        current limits. The combined strategy counts each instrument once. No
        method has live approval.
      </p>
      <div className="toolbar">
        <select
          aria-label="Additional slippage"
          disabled={busy}
          value={slip}
          onChange={(e) => {
            C(+e.target.value);
            R(undefined);
          }}
        >
          {[0, 10, 25, 50, 100].map((n) => (
            <option key={n} value={n}>
              +{n} bps per side
            </option>
          ))}
        </select>
        <button className="dark" disabled={busy} onClick={run}>
          {busy ? "Testing portfolios…" : "Run backtest"}
        </button>
        {saved.length > 0 && (
          <select
            aria-label="Saved experiments"
            disabled={busy}
            value={report?.record ?? ""}
            onChange={(e) => load(e.target.value)}
          >
            <option value="">Saved experiments</option>
            {saved.map((x) => (
              <option key={x.id} value={x.id}>
                #{x.id} · {x.asof} · {x.slip} bps
              </option>
            ))}
          </select>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {report && focus && (
        <>
          <details>
            <summary>
              Run #{report.record} · Snapshot {report.revision} · {report.slip}{" "}
              bps per side
            </summary>
            <p>
              {report.revision !== L.revision
                ? "Saved settings differ in revision from the current session. "
                : ""}
              Code {report.code.slice(0, 12)}
            </p>
            {Object.entries(report.limits).map(([k, v]) => (
              <div className="pair" key={k}>
                <span>{k}</span>
                <b>{cash(v * 100)}</b>
              </div>
            ))}
            {report.rules.map((m) => (
              <p key={m.key}>
                <b>{m.name}</b> — {m.rule}
              </p>
            ))}
          </details>
          <h3>
            Later test · {focus.start} to {focus.end}
          </h3>
          <p>
            Training, validation and test columns show net portfolio returns.
            Trades, drawdown and net P&amp;L cover the test window. Select any
            row for its fills.
          </p>
          <div className="scroll">
            <table className="research">
              <thead>
                <tr>
                  {[
                    "Method",
                    "Training",
                    "Validation",
                    "Test",
                    "Trades",
                    "Max drawdown",
                    "Net P&L",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.trials.map((x) => (
                  <tr
                    key={x.test.method}
                    className={x.test.method === selected ? "chosen" : ""}
                    onClick={() => S(x.test.method)}
                  >
                    <td>
                      <button className="symbol">{name(x.test.method)}</button>
                    </td>
                    <td>{pc(x.training.returnPct)}</td>
                    <td>{pc(x.validation.returnPct)}</td>
                    <td>{change(x.test.returnPct)}</td>
                    <td>{x.test.trades}</td>
                    <td>{x.test.drawdown.toFixed(2)}%</td>
                    <td>{cash(x.test.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <article>
            <h2>{name(selected)}</h2>
            <Stats
              pairs={[
                ["Gross after slippage", cash(focus.gross)],
                ["Fees", cash(focus.costs)],
                ["Net result", cash(focus.net)],
                [
                  "Average trade",
                  focus.expectancy == null ? "—" : cash(focus.expectancy),
                ],
                ["Win rate", focus.win == null ? "—" : focus.win + "%"],
                ["Profit factor", focus.profitFactor ?? "—"],
                ["Sharpe / annualised", focus.sharpe ?? "—"],
                ["Basket return", pc(focus.benchmark)],
                ["Excess return", focus.excess + " pp"],
              ]}
            />
            <p>
              {focus.missed} entries skipped after opening checks. Short
              simulated periods can produce extreme annualised figures. No
              inference about future performance is justified.
            </p>
            <details>
              <summary>Test trades ({focus.trades})</summary>
              {focus.fills.map((f, i) => (
                <div className="pair" key={i}>
                  <div>
                    <b>
                      {f.symbol} · {f.q} units
                    </b>
                    <small>
                      {f.start} → {f.end} · {f.reason}
                    </small>
                    <small>
                      {cash(f.entry)} → {cash(f.exit)}
                    </small>
                  </div>
                  <b>{cash(f.pnl)}</b>
                </div>
              ))}
              {!focus.trades && <p>No fills in this window.</p>}
            </details>
          </article>
          <article>
            <h2>Walk-forward review</h2>
            <p>
              At each boundary, rank methods by net P&amp;L on prior sessions
              only. Stay in cash if none finished positive. Each subsequent
              block starts flat, with room for a full five-session exit.
            </p>
            {report.folds.map((x) => (
              <div className="pair" key={x.start}>
                <div>
                  <strong>{name(x.method)}</strong>
                  <small>
                    Selected through {x.selectedThrough} · Tested {x.start} –{" "}
                    {x.end} · {x.trades} trades
                  </small>
                </div>
                {change(x.returnPct)}
              </div>
            ))}
          </article>
        </>
      )}
      <details>
        <summary>Execution and evaluation assumptions</summary>
        <p>
          Three fixed partitions start flat. The first uses sessions 17–45, the
          second 46–65 and the later test starts at 66. A signal at the prior
          close can fill at the next open only inside the original stop and
          target. Units cannot exceed the prior plan. Orders use a shared cash
          and stress budget. New orders precede exit credits. Day five exits at
          the close unless stopped or targeted first.
        </p>
        <p>
          Simulated fees are ₹10 plus 0.18% per side, plus selected adverse
          slippage. The reference holds nine equal-weight equities from opening
          to final close without costs. Sharpe uses daily returns, zero cash
          yield and 252 sessions per year. Repeated viewing compromises a
          holdout. These results are engineering checks only.
        </p>
      </details>
      <article>
        <h2>Research library</h2>
        <p>
          Open a rule for the observation and its competing explanation.
          Overlapping methods do not add votes.
        </p>
        {L.methods.map((m) => (
          <details key={m.key}>
            <summary>
              {m.name} ·{" "}
              {L.rows.filter((r) => r.signals.includes(m.key)).length} matches
            </summary>
            <p>
              {m.family} · {m.rule}
            </p>
            <p>
              <b>Challenge</b> — {m.challenge}
            </p>
          </details>
        ))}
      </article>
      <details>
        <summary>Independent risk checks</summary>
        <p>
          The stress exit uses the larger of 5% and three trailing standard
          deviations below the stop. A holding consumes the greater of stressed
          original loss or downside from current liquidation value. Positive
          correlations of 0.70 or higher over 15 sessions, missing variation and
          ETF constituent overlap count toward the cluster cap.
        </p>
        <p>
          Daily, calendar-week and peak loss limits use liquidation equity.
          Sector, cash, liquidity and exposure constraints apply independently.
          BASK represents MESA (50%), ORIN (30%) and FENN (20%). Direct overlap
          reserves the entire related position conservatively.
        </p>
        <p>
          Rapid events, deteriorating results and unclear catalysts reduce paper
          budgets. Actual entry is at a simulated close. Gaps use the next
          opening price. A stop precedes the target if intraday order is
          unknown. Positions expire after five subsequent sessions.
        </p>
      </details>
    </>
  );
}
