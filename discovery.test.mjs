import test from "node:test";
import assert from "node:assert/strict";
import { completedCutoff, universe } from "./universe.mjs";
import { validateRule } from "./web/ruleValidation.ts";
import {
  breadth,
  candles,
  methods,
  history,
  outcome,
} from "./web/discoveryMetrics.ts";

test("NSE catalogue extracts an equity and sector index and rejects a fund", () => {
  const header =
    "instrument_token,tradingsymbol,name,instrument_type,exchange,segment,lot_size";
  const data = universe(
    [
      header,
      '11,TEST,"TEST, LTD",EQ,NSE,NSE,1',
      "12,NIFTY METAL,NIFTY METAL,,NSE,INDICES,0",
      "13,TESTETF,TEST ETF,EQ,NSE,NSE,1",
    ].join("\n"),
  );
  assert.deepEqual(data, {
    equities: [{ symbol: "TEST", token: 11 }],
    indices: [{ symbol: "NIFTY METAL", token: 12 }],
    excluded: 1,
  });
});
test("breadth reports insufficient coverage before promoting research candidates", () => {
  const quote = {
    symbol: "TEST",
    last: 101,
    previous: 100,
    volume: 200000,
    stamp: "2026-12-31 17:30:00",
  };
  const a = breadth(
    [quote, { ...quote, symbol: "OLD", stamp: "2026-12-10 13:00:00" }],
    2,
    "2027-01-02",
  );
  assert.equal(a.list.length, 1);
  assert.deepEqual(a.picks, []);
  assert.equal(breadth([quote], 1, "2027-01-02").regime, "Broad advance");
});
const rows = Array.from({ length: 160 }, (_, i) => [
  new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
  100 * 1.01 ** i,
  103 * 1.01 ** i,
  99 * 1.01 ** i,
  102 * 1.01 ** i,
  1000 + i,
]);
const bars = candles(rows, "2027-01-02");
test("the closing scan accepts candles only after the IST cutoff", () => {
  assert.equal(
    completedCutoff(Date.parse("2027-01-04T10:44:59Z")),
    "2027-01-03",
  );
  assert.equal(
    completedCutoff(Date.parse("2027-01-04T10:45:00Z")),
    "2027-01-04",
  );
  assert.throws(() => candles([rows[0]], rows[0][0]));
  assert.equal(candles([rows[0]], rows[0][0], false, true).length, 1);
});
test("historical windows apply costs and prospective evaluation cannot use prior bars", () => {
  assert.throws(() => candles([rows[0], rows[0]], "2027-01-02"));
  assert.ok(methods(bars).includes("Momentum"));
  const study = history(bars, [], "Momentum", 30),
    gross = history(bars, [], "Momentum", 0);
  assert.ok(study[0].n && study[1].n);
  assert.ok(Math.abs(gross[1].avg - study[1].avg - 0.3) < 1e-9);
  const caseRow = {
    symbol: "TEST",
    method: "Momentum",
    start: bars[60].date,
    price: bars[60].close,
  };
  assert.equal(
    outcome(caseRow, bars, bars[80].date),
    (bars[85].close / bars[81].open - 1) * 100,
  );
  assert.equal(outcome(caseRow, bars, bars.at(-1).date), null);
});

test("validation groups simultaneous events and keeps later outcomes out of the earlier split", () => {
  const series = bars.map((x) => ({ ...x, volume: 1e6 }));
  const split = series[100].date;
  const result = validateRule(
    { FIRST: series, SECOND: series },
    series,
    "Momentum",
    split,
    30,
    80,
  );
  assert.equal(result.symbols, 2);
  assert.ok(result.earlier.dates >= 1 && result.later.dates >= 1);
  assert.equal(result.later.n, result.later.dates * 2);
  assert.ok(Math.abs(result.later.mean - result.later.stressed - 0.5) < 1e-9);
  const altered = series.map((b, i) => (i < 100 ? b : { ...b, volume: 1 }));
  assert.deepEqual(
    validateRule(
      { FIRST: altered, SECOND: series },
      series,
      "Momentum",
      split,
      30,
      80,
    ).earlier,
    result.earlier,
  );
});
