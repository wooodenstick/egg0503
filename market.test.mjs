import { test } from "node:test";
import assert from "node:assert/strict";
import {
  selectFeed,
  rupee,
  study,
  response,
  readPrices,
} from "./web/market.ts";
import { currency, inventory } from "./market-feed.mjs";
import archive from "./web/observations.json" with { type: "json" };
test("dated public observations and missing feeds", () => {
  assert.throws(() => currency("<html>"));
  assert.throws(() => inventory(""));
  assert.equal(selectFeed(archive, {}).fx, false);
  assert.equal(
    selectFeed(archive, { ...archive, oil: archive.oil.slice(0, -1) }).stocks,
    false,
  );
  const series = rupee(archive);
  assert.equal(response(series, "2026-12-14").before[0], "2026-12-11");
  assert.equal(response(series, "2026-12-14").after[0], "2026-12-15");
  assert.equal(response(series, "2027-02-01"), null);
  assert.equal(series.at(-1)[1], archive.inr.at(-1)[1] / archive.usd.at(-1)[1]);
});
test("history input and backward-looking comparisons", () => {
  const lines = archive.oil.map(([d, v]) => [d, v, v, v].join(","));
  const csv = "date,open,close,volume\n" + lines.join("\n");
  const parsed = readPrices(csv, "2027-01-01");
  assert.throws(() => readPrices(csv + "\n" + lines.at(-1), "2027-01-01"));
  assert.throws(() => readPrices(csv, "2026-01-01"));
  const result = study(parsed.close);
  assert.equal(parsed.gap, result.move);
  assert.ok(result.past.every((x) => x.date < result.last[0]));
  assert.equal(study(parsed.close.slice(-22)).past.length, 0);
});
