import assert from "node:assert/strict";
import test from "node:test";
import { dailyPlan } from "./web/todayPlan.ts";
const date = "2027-01-04";
const snapshot = {
  holdings: [
    { venue: "NSE", symbol: "SAMPLE", product: "CNC", quantity: 2, last: 90 },
  ],
  positions: [],
};
const book = {
  notes: [],
  reviews: [],
  editions: [
    {
      id: "edition",
      date,
      created: date + "T12:00:00Z",
      requested: 100,
      usable: 95,
      tested: 24,
      cases: [{ symbol: "OTHER" }],
    },
  ],
};
test("a recorded floor breach takes priority over discovery", () => {
  const result = dailyPlan(
    {
      ...book,
      notes: [
        {
          security: "NSE|SAMPLE|CNC",
          symbol: "SAMPLE",
          quantity: 2,
          floor: 100,
          budget: 40,
          due: "2027-01-10",
        },
      ],
    },
    snapshot,
    date,
    true,
  );
  assert.equal(result.headline, "Review existing exposure first");
  assert.equal(result.steps[0].title, "Review SAMPLE");
});
test("the opening plan requires coverage and handles already-reviewed names", () => {
  assert.equal(
    dailyPlan(book, undefined, date, true).headline,
    "Check your data first",
  );
  assert.equal(
    dailyPlan(book, snapshot, date, true).headline,
    "Investigate OTHER",
  );
  assert.equal(
    dailyPlan(
      {
        ...book,
        candidateDecisions: [
          { edition: "edition", symbol: "OTHER", decision: "Pass" },
        ],
      },
      snapshot,
      date,
      true,
    ).headline,
    "Monitor your recorded decisions",
  );
  assert.equal(
    dailyPlan(book, snapshot, "2027-01-05", false).headline,
    "Wait for the closing scan",
  );
  assert.equal(
    dailyPlan(
      { ...book, editions: [{ ...book.editions[0], tested: 0, cases: [] }] },
      snapshot,
      date,
      true,
    ).headline,
    "Check the candle coverage",
  );
});
