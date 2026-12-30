import { analyse } from "./web/portfolio.ts";
import test from "node:test";
import assert from "node:assert/strict";
const one = {
  symbol: "A",
  venue: "NSE",
  product: "CNC",
  quantity: 3,
  average: 12.5,
  pending: 2,
};
test("holding cost in paise excludes pending, flat and short positions", () => {
  const data = analyse(
    [one],
    [
      { ...one, quantity: -2 },
      { ...one, quantity: 0 },
    ],
  );
  assert.equal(data.total, 3750);
  assert.equal(data.pending, 1);
  assert.equal(data.short, 1);
  assert.equal(data.long, 0);
  assert.equal(data.overlaps, 1);
});
test("ranking, precision, incomplete and ambiguous inputs", () => {
  const two = { ...one, symbol: "B", average: 37.5 };
  const data = analyse([one, two], []);
  assert.equal(data.ranked[0].cost / data.total, 0.75);
  for (const rows of [
    [],
    [one, one],
    [{ ...one, quantity: 0 }],
    [{ ...one, quantity: -1 }],
    [one, { ...two, average: 0 }],
    [{ ...one, average: Infinity }],
  ]) {
    assert.equal(analyse(rows, []).total, null);
  }
});

import { report, compare, checks } from "./web/portfolio.ts";
test("consistent basis for weights when Kite omits a quote", () => {
  const s = {
    holdings: [
      { ...one, last: 10 },
      { ...one, symbol: "B", last: 20 },
    ],
    positions: [],
  };
  assert.equal(report(s).value, 9000);
  assert.equal(report(s).weights[0].weight, 2 / 3);
  s.holdings[0].last = null;
  assert.equal(report(s).value, null);
  assert.equal(report(s).weights[0].weight, 0.5);
});
test("redeployment uses remaining return and friction before risk hurdle", () => {
  assert.equal(compare(10000, 10, 12, 200, 1).clears, false);
  assert.equal(compare(10000, 10, 12, 0, 1).clears, true);
  assert.equal(compare(10000, 10, 11, 0, 1).clears, false);
  assert.equal(compare(1, 10, 12, 1, 0), null);
});
test("review date and floor operate independently", () => {
  const note = { floor: 90, budget: 80, quantity: 10, due: "2026-05-01" };
  assert.equal(checks(note, 100, "2026-04-30").over, true);
  assert.equal(checks(note, 90, "2026-04-30").breached, true);
  assert.equal(checks(note, null, "2026-05-01").due, true);
  assert.equal(checks(note, null, "2026-05-01").downside, null);
});
