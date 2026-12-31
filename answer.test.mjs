import { test } from "node:test";
import assert from "node:assert/strict";
import { privateResearch } from "./web/answer.ts";
const s = {
  asOf: "fixture",
  holdings: [{ symbol: "BSE", average: 30, last: 40, quantity: 10 }],
  positions: [],
  balance: 100,
  journalKey: "secret-never-in-context",
};
const book = {
  notes: [],
  reviews: [],
  research: [
    {
      symbol: "BSE",
      published: "2025-05-01",
      added: "2025-05-02T00:00:00Z",
      source: "owner reference",
      finding: "Unaudited",
    },
    {
      symbol: "BSE",
      published: "2027-05-01",
      added: "2027-05-02T00:00:00Z",
      source: "future",
      finding: "future data",
    },
  ],
};
const ctx = { s, book, now: "2026-01-01T00:00:00Z", thread: "first" };
test("price below an unverified high cannot authorise a purchase", () => {
  const out = privateResearch.answer({
    ...ctx,
    question: "Should I buy BSE today? It is low from its all time high.",
  });
  assert.match(out.answer, /cannot verify the all-time high/);
  assert.match(out.answer, /No trade recommendation/);
  assert.match(out.answer, /Unaudited/);
  assert.doesNotMatch(JSON.stringify(out), /secret-never|future data/);
});
test("remember prior research across chats without merging unrelated securities", () => {
  const out = privateResearch.answer({
    ...ctx,
    book: {
      ...book,
      chats: [
        {
          subject: "BSE",
          thread: "other",
          question: "Check prior thesis",
          created: "2025-12-01",
        },
        {
          subject: "EXAMPLE",
          thread: "other",
          question: "Irrelevant",
          created: "2025-12-02",
        },
      ],
    },
    question: "Remember BSE?",
  });
  assert.match(out.answer, /Check prior thesis/);
  assert.doesNotMatch(out.answer, /Irrelevant/);
});
test("recorded invalidation is retrieved as evidence", () => {
  const n = {
    id: "1",
    root: "1",
    symbol: "BSE",
    security: "A",
    floor: 41,
    quantity: 10,
    budget: 100,
    due: "2025-12-31",
    decision: "Hold",
    caseFor: "Hypothesis",
    against: "Dissent",
    invalid: "Evidence missing",
  };
  const out = privateResearch.answer({
    ...ctx,
    book: { ...book, notes: [n] },
    question: "Is BSE due for review?",
  });
  for (const term of [
    "Dissent",
    "at or below",
    "Due for review",
    "Evidence missing",
  ])
    assert.ok(out.answer.includes(term));
});
