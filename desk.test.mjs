import test from "node:test";
import assert from "node:assert/strict";
import { parseFeed, channels } from "./news-feed.mjs";
import { readPrices } from "./web/market.ts";
import {
  describe,
  compareWindows,
  correlation,
  capacity,
  aligned,
} from "./web/studies.ts";
import {
  readBook,
  saveBook,
  backup,
  recover,
  merged,
} from "./web/privateBook.ts";
const wrap = (s) => "<rss><channel>" + s + "</channel></rss>";
const entry = (href, date) =>
  "<item><title>News &amp; notices</title><link>" +
  href +
  "</link><pubDate>" +
  date +
  "</pubDate></item>";
test("feed time precision, duplicate, domain and parser limits", () => {
  const first = entry("/notice", "31 Dec, 2025 +0530");
  const f = parseFeed(
    wrap(
      first +
        first +
        entry("https://example.com", "") +
        entry("/other", "") +
        entry("/third", "Wed, 30 Dec 2026 09:00:00 EST"),
    ),
    channels[0],
  );
  assert.equal(f.items.length, 3);
  assert.equal(f.skipped, 1);
  assert.equal(f.items[0].day, "2025-12-31");
  assert.equal(f.items[0].time, undefined);
  assert.equal(f.items[1].time, undefined);
  assert.equal(f.items[2].time, "2026-12-30T14:00:00.000Z");
  assert.throws(() => parseFeed("<!DOCTYPE rss>" + wrap(first), channels[0]));
  assert.throws(() => parseFeed("<html/>", channels[0]));
});
const lines = Array.from({ length: 300 }, (_, i) =>
  [
    new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
    100 + i,
    102 + i,
    99 + i,
    101 + i,
    1000 + i,
  ].join(","),
);
const parse = (list) =>
  readPrices(
    "date,open,high,low,close,volume\n" + list.join("\n"),
    "2026-01-01",
  ).bars;
test("Wilder, EMA, OHLC, alignment and denominators", () => {
  const b = parse(lines),
    d = describe(b);
  assert.equal(d.price, 400);
  assert.equal(d.ma20, 390.5);
  assert.equal(d.rsi, 100);
  assert.equal(d.atr, 3);
  assert.ok(Math.abs(d.macd - 7) < 1e-8);
  assert.ok(Math.abs(d.signal - 7) < 1e-8);
  assert.equal(d.drawdown, 0);
  assert.equal(d.volume, 1299 / 1288.5);
  assert.equal(correlation(b, b), 1);
  assert.equal(aligned(b, b.slice(0, -1)), false);
  assert.throws(() =>
    parse([...lines.slice(0, -1), "2025-01-01,10,9,8,10,20"]),
  );
  const flat = describe(b.map((r) => ({ ...r, close: 100 })));
  assert.equal(flat.rsi, null);
});
test("no cross-split label, no overlapping exposure, costs reduce returns", () => {
  const b = parse(lines);
  const a = compareWindows(b, 0, "Momentum"),
    c = compareWindows(b, 50, "Momentum");
  assert.equal(a.early.n, 37);
  assert.equal(a.late.n, 17);
  assert.ok(Math.abs(a.late.avg - c.late.avg - 0.5) < 1e-9);
  assert.deepEqual(
    a.early,
    compareWindows(
      b.map((x, i) => (i >= 210 ? { ...x, close: x.close / 3 } : x)),
      0,
      "Momentum",
    ).early,
  );
});
test("risk cannot exceed remaining budget", () => {
  assert.equal(
    capacity(100, 95, 90, 1, 100, 12, 10000, 500, 500, 100).units,
    8,
  );
  assert.equal(
    capacity(100, 95, 90, 1, 100, 101, 10000, 500, 500, 100).units,
    0,
  );
  assert.throws(() => capacity(100, 95, 98, 1, 100, 0, 10000, 500, 500, 100));
});
test("legacy key migration, rollback, conflict and passphrase recovery", async () => {
  const records = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: (k) => records.get(k) ?? null,
      setItem: (k, v) => records.set(k, v),
    },
    configurable: true,
  });
  const key = () =>
    Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64");
  const a = key(),
    b = key(),
    book = { notes: [], reviews: [], watch: ["CHECK"] };
  const original = await saveBook(a, book, null);
  await assert.rejects(readBook(key()));
  assert.deepEqual((await readBook(a, b)).book, book);
  assert.equal(records.get("golden-egg.private.v1.rollback"), original);
  assert.deepEqual((await readBook(key(), b)).book, book);
  await assert.rejects(saveBook(a, book, original));
  const pass = "recovery test only 1234",
    data = await backup(book, pass);
  assert.equal(data.includes("CHECK"), false);
  assert.deepEqual(await recover(data, pass), book);
  await assert.rejects(recover(data, pass + "!"));
  const bad = JSON.parse(data);
  bad.cipher = (bad.cipher[0] === "a" ? "b" : "a") + bad.cipher.slice(1);
  await assert.rejects(recover(JSON.stringify(bad), pass));
  assert.deepEqual(merged(book, book).watch, book.watch);
});
import { window31 } from "./web/portfolio.ts";
test("subscription review uses 31 Indian calendar dates including activation", () => {
  assert.deepEqual(window31("2027-01-04", "2027-01-04"), {
    index: 1,
    end: "2027-02-03",
  });
  assert.equal(window31("2027-01-04", "2027-02-03").index, 31);
  assert.equal(window31("2027-01-04", "2027-02-04").index, 32);
});
