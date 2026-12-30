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
