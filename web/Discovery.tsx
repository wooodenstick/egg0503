import React, { useMemo, useRef, useState } from "react";
import type { Book } from "./portfolio";
import type { Bar } from "./market";
import { marketRequest } from "./kiteRead";
import { CandidateDesk } from "./CandidateDesk";
import { RuleLab } from "./RuleLab";
import {
  breadth,
  candles,
  history,
  india,
  methods,
  outcome,
  questions,
  returns,
  same,
  type Archive,
  type Instrument,
  type Quote,
} from "./discoveryMetrics";

const format = (value: number | null) =>
  value == null ? "—" : value.toFixed(2) + "%";
type Catalog = {
  equities: Instrument[];
  indices: Instrument[];
  excluded: number;
};
type Report = {
  created: string;
  coverage: ReturnType<typeof breadth>;
  requested: number;
  excluded: number;
  missing: number;
  histories: Record<string, Bar[]>;
  indices: string[];
  tested: number;
  skipped: Record<string, number>;
  cases: Archive["cases"];
  attempted: string[];
  sessionCutoff: string;
  acquiredOn: string;
  quotesAt: string;
};
type Props = {
  enabled: boolean;
  book: Book;
  save: (book: Book, msg: string) => Promise<boolean>;
  saving: boolean;
};

export function Discovery({ enabled, book, save, saving }: Props) {
  const [report, setReport] = useState<Report>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<{
    id: string;
    data: Record<string, Bar[]>;
  }>();
  const [cost, setCost] = useState("");
  const [notice, setNotice] = useState("");
  const [depth, setDepth] = useState(60);
  const controller = useRef<AbortController | undefined>(undefined);
  const catalog = useRef<{ day: string; data: Catalog } | undefined>(undefined);
  React.useEffect(() => () => controller.current?.abort(), []);
  async function run(saved?: Archive, continueScan = false) {
    if (controller.current || !enabled) return;
    const cancel = new AbortController();
    controller.current = cancel;
    setBusy(true);
    setNotice("");
    const day = india();
    const prior = continueScan ? report : undefined;
    const indianTime = new Date(Date.now() + 19800000);
    const minutes = indianTime.getUTCHours() * 60 + indianTime.getUTCMinutes();
    const sessionCutoff = india(Date.now() - (minutes < 975 ? 86400000 : 0));
    const read = (payload: Parameters<typeof marketRequest>[0]) =>
      marketRequest(payload, cancel.signal);
    const complete = () => {
      if (cancel.signal.aborted || day !== india())
        throw Error("Scan interrupted.");
    };
    try {
      setStatus("Reading the NSE instrument list…");
      const cache = catalog.current;
      const data: Catalog =
        cache?.day === day ? cache.data : await read({ action: "universe" });
      catalog.current = { day, data };
      const bySymbol = new Map(
        [...data.equities, ...data.indices].map((x) => [x.symbol, x.token]),
      );
      if (
        prior &&
        (prior.acquiredOn !== day || prior.sessionCutoff !== sessionCutoff)
      )
        throw Error(
          "A new date or closing window began. Start a fresh edition.",
        );
      const histories: Record<string, Bar[]> = Object.assign(
        Object.create(null),
        prior?.histories,
      );
      async function load(names: string[], index = false) {
        for (const symbol of names) {
          const token = bySymbol.get(symbol);
          if (!token) continue;
          setStatus("Reading completed sessions · " + symbol);
          const result = await read({ action: "daily", token });
          if (!result) continue;
          if (!saved && result.cutoff && result.cutoff !== sessionCutoff)
            throw Error(
              "The closing window changed during the scan. Start a fresh edition.",
            );
          try {
            histories[symbol] = candles(
              result.bars,
              result.cutoff ?? day,
              index,
              !!result.cutoff,
            );
          } catch {
            continue;
          }
        }
      }
      if (saved) {
        await load(["NIFTY 50"], true);
        await load([...new Set(saved.cases.map((c) => c.symbol))]);
        complete();
        setReview({ id: saved.id, data: histories });
        setStatus("Follow-up checked against completed sessions.");
        return;
      }
      const quotes: Quote[] = [];
      const symbols = data.equities.map((x) => x.symbol);
      for (let i = 0; !prior && i < symbols.length; i += 160) {
        setStatus("Requesting quotes · " + i + " of " + symbols.length);
        const result = await read({
          action: "sweep",
          symbols: symbols.slice(i, i + 160),
        });
        quotes.push(...result.rows);
      }
      const coverage =
        prior?.coverage ?? breadth(quotes, symbols.length, day, symbols.length);
      const quotesAt = prior?.quotesAt ?? new Date().toISOString();
      const previousNames = new Set(prior?.attempted ?? []);
      const batch = coverage.picks
        .filter((symbol) => !previousNames.has(symbol))
        .slice(0, depth);
      const attempted = [...previousNames, ...batch];
      const indices = data.indices.map((x) => x.symbol);
      if (!prior) await load(indices, true);
      await load(batch);
      complete();
      const benchmark = histories["NIFTY 50"] ?? [];
      const recent = (b: Bar[]) =>
        b.length >= 51 &&
        Date.parse(day) - Date.parse(b.at(-1)!.date) <= 5 * 86400000;
      const skipped: Record<string, number> = {};
      const tested = attempted.filter((symbol) => {
        const b = histories[symbol];
        const reason =
          !b || !recent(b)
            ? "Missing, short or stale history"
            : benchmark.length && !same(b, benchmark)
              ? "Sessions differ from the benchmark"
              : !b
                    .slice(-50)
                    .every(
                      (x, i) =>
                        x.open / b[b.length - 51 + i].close > 0.75 &&
                        x.open / b[b.length - 51 + i].close < 1.25,
                    )
                ? "Large gap needs reconciliation"
                : b.slice(-20).reduce((s, x) => s + x.volume * x.close, 0) /
                      20 <
                    1e7
                  ? "Below ₹1 crore average daily traded value"
                  : "";
        if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
        return !reason;
      });
      const cases = tested.flatMap((symbol) => {
        const b = histories[symbol],
          last = b.at(-1)!;
        return methods(b, benchmark).map((method) => ({
          symbol,
          method,
          start: last.date,
          price: last.close,
        }));
      });
      setReport({
        created: new Date().toISOString(),
        coverage,
        requested: symbols.length,
        excluded: data.excluded,
        missing: prior?.missing ?? symbols.length - quotes.length,
        histories,
        indices,
        tested: tested.length,
        skipped,
        cases,
        attempted,
        sessionCutoff,
        acquiredOn: day,
        quotesAt,
      });
      setStatus("Edition ready.");
    } catch (e) {
      setStatus(
        (e instanceof Error ? e.message : "Scan failed.") +
          (report ? " Previous edition retained." : ""),
      );
    } finally {
      controller.current = undefined;
      setBusy(false);
    }
  }
  const ledger = book.editions ?? [];
  const reference = report?.histories["NIFTY 50"] ?? [];
  const validationHistories = useMemo(
    () =>
      Object.fromEntries(
        (report?.attempted ?? []).flatMap((symbol) => {
          const bars = report?.histories[symbol];
          return bars?.length ? [[symbol, bars]] : [];
        }),
      ),
    [report],
  );
  const shortlist = useMemo(
    () =>
      report
        ? [...new Set(report.cases.map((c) => c.symbol))].sort((a, b) => {
            const score = (s: string) =>
              report.cases.filter(
                (x) =>
                  x.symbol === s &&
                  [
                    "Breakout",
                    "Momentum",
                    "Trend pullback",
                    "Relative strength",
                  ].includes(x.method),
              ).length;
            return (
              score(b) - score(a) ||
              returns(report.histories[b]).month -
                returns(report.histories[a]).month ||
              a.localeCompare(b)
            );
          })
        : [],
    [report],
  );
  const basisPoints = cost.trim() ? Number(cost) : NaN;
  return (
    <section className="folio">
      <small>Private research · NSE cash market</small>
      <h2>The market edition</h2>
      <p>
        Survey eligible NSE quotes, then study the strongest movers, weakest
        movers and highest-turnover names. After 4:15 pm IST the scan requests
        that day’s candle. Check the returned date. During the session quotes
        are provisional.
      </p>
      <label>
        Histories per pass{" "}
        <select
          value={depth}
          disabled={busy}
          onChange={(e) => setDepth(Number(e.target.value))}
        >
          <option value={24}>24 · Quick scan</option>
          <option value={60}>60 · Standard scan</option>
          <option value={120}>120 · Extended scan</option>
          <option value={240}>240 · Wider scan</option>
        </select>
      </label>
      <button disabled={!enabled || busy} onClick={() => void run()}>
        Scan NSE and publish edition
      </button>
      {report && report.attempted.length < report.coverage.picks.length && (
        <button
          disabled={!enabled || busy}
          onClick={() => void run(undefined, true)}
        >
          Check next{" "}
          {Math.min(
            depth,
            report.coverage.picks.length - report.attempted.length,
          )}{" "}
          histories
        </button>
      )}
      {busy && (
        <button onClick={() => controller.current?.abort()}>Stop scan</button>
      )}
      {!enabled && <p>Paid Kite data is unavailable in this session.</p>}
      <p role="status">{status}</p>
      {report && (
        <>
          <div className="newslead">
            <small>
              Quote snapshot finished{" "}
              {new Date(report.quotesAt).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}{" "}
              IST · quote session {report.coverage.date || "unavailable"}
            </small>
            <h3>{report.coverage.regime}</h3>
            <p>
              {report.coverage.up} advancing · {report.coverage.down} declining
              ·{" "}
              {report.coverage.list.length -
                report.coverage.up -
                report.coverage.down}{" "}
              unchanged among {report.coverage.list.length} comparable quotes.
            </p>
            <p>
              {report.requested} requested · {report.missing} missing ·{" "}
              {report.excluded} excluded at instrument selection. Other dates
              and undated quotes are omitted from breadth.
            </p>
            <p>
              Nifty 50 daily candle ·{" "}
              {report.histories["NIFTY 50"]?.at(-1)?.date ?? "unavailable"}. A
              lag behind the quote session means the two views cover different
              sessions.
            </p>
          </div>
          <h3>Sector rotation</h3>
          <p>
            Five-session return and change versus the preceding five sessions.
            Relative return uses Nifty 50 over matching sessions.
          </p>
          {report.indices
            .filter((x) => x !== "NIFTY 50")
            .sort(
              (a, b) =>
                ((report.histories[b]?.length ?? 0) >= 21
                  ? returns(report.histories[b]).week
                  : -Infinity) -
                ((report.histories[a]?.length ?? 0) >= 21
                  ? returns(report.histories[a]).week
                  : -Infinity),
            )
            .map((symbol) => {
              const b = report.histories[symbol] ?? [];
              const r =
                b.length >= 21 &&
                Date.parse(india()) - Date.parse(b.at(-1)!.date) <= 5 * 86400000
                  ? returns(b)
                  : null;
              return (
                <div className="tickerline" key={symbol}>
                  <strong>{symbol}</strong>
                  <span>
                    {r
                      ? format(r.week) +
                        " · " +
                        (r.week - r.prior).toFixed(2) +
                        " pp"
                      : "Unavailable"}
                  </span>
                  <span>
                    {r && same(b, reference)
                      ? (r.week - returns(reference).week).toFixed(2) +
                        " pp vs Nifty 50"
                      : "Benchmark comparison unavailable"}
                  </span>
                </div>
              );
            })}
          {!report.indices.some((x) => x !== "NIFTY 50") && (
            <p>Sector indices were unavailable in the instrument list.</p>
          )}
          <h3>Research shortlist</h3>
          <RuleLab
            key={report.created}
            histories={validationHistories}
            benchmark={reference}
            sample="Current scan cohort selected from the quote snapshot"
          />
          {Object.entries(report.skipped).map(([reason, count]) => (
            <small key={reason}>
              {count} excluded · {reason}
            </small>
          ))}
          <p>
            {report.tested} of {report.attempted.length} checked names met the
            history and liquidity checks. {shortlist.length} matched a research
            method. Ranked by bullish method count, then 20-session return.
            Check issuer filings and corporate actions before drawing
            conclusions. <a href="#newsroom">Newsroom</a>
          </p>
          <p>
            {report.attempted.length} of {report.coverage.picks.length}{" "}
            quote-screened names checked in this tab. Subsequent passes reuse
            this quote snapshot. Refreshing the page starts a new scan.
          </p>
          <label>
            Estimated round-trip cost for historical comparisons · basis points
            <input
              type="number"
              min="0"
              max="999"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </label>
          {shortlist.map((symbol) => (
            <details key={symbol}>
              <summary>
                {symbol} ·{" "}
                {report.cases
                  .filter((c) => c.symbol === symbol)
                  .map((c) => c.method)
                  .join(" / ")}
              </summary>
              <p>
                Completed history through{" "}
                {report.histories[symbol].at(-1)?.date}. Rules share inputs and
                may flag conflicting evidence.
              </p>
              {report.cases
                .filter((c) => c.symbol === symbol)
                .map((c) => {
                  const study =
                    Number.isFinite(basisPoints) &&
                    basisPoints >= 0 &&
                    basisPoints <= 999
                      ? history(
                          report.histories[symbol],
                          reference,
                          c.method,
                          basisPoints,
                        )
                      : null;
                  return (
                    <div key={c.method}>
                      <strong>{c.method}</strong>
                      <p>{questions[c.method]}</p>
                      {study && (
                        <p>
                          {["Earlier window", "Later window", "Later baseline"]
                            .map(
                              (label, i) =>
                                label +
                                " · " +
                                study[i].n +
                                " observations · mean " +
                                format(study[i].avg) +
                                " · " +
                                study[i].positive +
                                " positive · worst " +
                                format(study[i].worst),
                            )
                            .join(" / ")}
                        </p>
                      )}
                    </div>
                  );
                })}
              <small>
                Descriptive single-security comparison. Signals use prior bars,
                enter at the next open and measure through the fifth close.
                Samples can be sparse. The later window reflects securities
                selected today.
              </small>
            </details>
          ))}
          {!shortlist.length && <p>There are no candidates in this edition.</p>}
          <button
            disabled={
              busy || saving || ledger.some((e) => e.created === report.created)
            }
            onClick={async () => {
              const entry: Archive = {
                id: crypto.randomUUID(),
                created: report.created,
                date: report.coverage.date,
                requested: report.requested,
                usable: report.coverage.list.length,
                tested: report.tested,
                cases: report.cases,
              };
              const ok = await save(
                { ...book, editions: [entry, ...ledger] },
                "Edition recorded.",
              );
              setNotice(
                ok
                  ? "Edition saved to the encrypted journal."
                  : "Edition could not be saved. Refresh the journal before retrying.",
              );
            }}
          >
            Record edition for follow-up
          </button>
          <p role="status">{notice}</p>
        </>
      )}
      <h3>Prospective review</h3>
      <p>
        Saved candidates are evaluated from the first completed session after
        the edition was recorded. Returns run from that open to the fifth close
        before costs.
      </p>
      {ledger.map((entry) => (
        <details key={entry.id}>
          <summary>
            {new Date(entry.created).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            })}{" "}
            IST · {entry.cases.length} method matches
          </summary>
          <p>
            {entry.usable} comparable of {entry.requested} requested ·{" "}
            {entry.tested} histories checked.
          </p>
          <button
            disabled={!enabled || busy || !entry.cases.length}
            onClick={() => void run(entry)}
          >
            Check five-session outcomes
          </button>
          {(() => {
            const candidates = entry.cases.filter(
              (c, i) =>
                entry.cases.findIndex((x) => x.symbol === c.symbol) === i,
            );
            const previous = (book.editionReviews ?? []).find(
              (x) => x.edition === entry.id,
            );
            const checked = review?.id === entry.id;
            const results = Object.fromEntries(
              candidates.flatMap((c) => {
                const value = checked
                  ? outcome(
                      c,
                      review.data[c.symbol] ?? [],
                      india(Date.parse(entry.created)),
                      review.data["NIFTY 50"] ?? [],
                    )
                  : null;
                return value == null ? [] : [[c.symbol, value]];
              }),
            );
            const changed = Object.entries(results).some(
              ([symbol, value]) => previous?.returns[symbol] !== value,
            );
            return (
              <>
                {candidates.map((c) => (
                  <div className="tickerline" key={c.symbol}>
                    <strong>{c.symbol}</strong>
                    <span>
                      {entry.cases
                        .filter((x) => x.symbol === c.symbol)
                        .map((x) => x.method)
                        .join(" / ")}
                    </span>
                    <span>
                      {checked || previous
                        ? format(
                            results[c.symbol] ??
                              previous?.returns[c.symbol] ??
                              null,
                          )
                        : "Awaiting check"}
                    </span>
                  </div>
                ))}
                {checked && changed && (
                  <button
                    disabled={saving}
                    onClick={async () => {
                      const mark = {
                        id: crypto.randomUUID(),
                        created: new Date().toISOString(),
                        edition: entry.id,
                        returns: { ...previous?.returns, ...results },
                      };
                      const ok = await save(
                        {
                          ...book,
                          editionReviews: [
                            mark,
                            ...(book.editionReviews ?? []),
                          ],
                        },
                        "Outcomes recorded.",
                      );
                      setStatus(
                        ok
                          ? "Outcomes saved to the encrypted journal."
                          : "Could not save. Refresh the journal before retrying.",
                      );
                    }}
                  >
                    Save available outcomes
                  </button>
                )}
              </>
            );
          })()}
          <small>
            A dash means the window is incomplete or the original close could
            not be reconciled.
          </small>
          <CandidateDesk entry={entry} book={book} save={save} busy={saving} />
        </details>
      ))}
    </section>
  );
}
