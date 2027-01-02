import test from "node:test";
import assert from "node:assert/strict";
import kite from "./api/kite.mjs";
const host = "egg0503.vercel.app",
  origin = "https://" + host;
const req = async (
  action,
  cookie = "",
  url = "/api/kite",
  headers = {},
  symbol,
  reference,
) => {
  const res = {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.code = code;
      return this;
    },
    json(data) {
      this.data = data;
    },
    end() {},
  };
  await kite(
    {
      method: action ? "POST" : "GET",
      headers: {
        cookie,
        host,
        origin,
        "content-type": "application/json",
        ...headers,
      },
      url,
      body: {
        action,
        symbol,
        reference,
        symbols: action === "quotes" ? symbol : undefined,
      },
    },
    res,
  );
  res.cookie = res.headers["Set-Cookie"]?.split(";")[0];
  assert.match(res.headers["Cache-Control"], /no-store/);
  return res;
};
test("owner-only Kite Personal session", async (t) => {
  Object.assign(process.env, {
    KITE_API_KEY: "fixture",
    KITE_USER_ID: "OWNER",
    KITE_API_SECRET: "sample",
    VERCEL_ENV: "production",
  });
  let owner = "OTHER";
  const row = {
    tradingsymbol: "EXAMPLE",
    exchange: "NSE",
    product: "CNC",
    quantity: 7,
    average_price: 75,
    t1_quantity: 2,
    last_price: 73,
    pnl: -14,
  };
  const calls = [];
  const referenceDay = new Date(Date.now() - 2 * 86400000)
    .toISOString()
    .slice(0, 10);
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    calls.push(url);
    assert.equal(opts.redirect, "error");
    if (url.endsWith("/session/token")) {
      assert.equal(opts.method, "POST");
      return Response.json({
        status: "success",
        data: {
          user_id: owner,
          api_key: opts.body.get("api_key"),
          access_token: "temporary",
        },
      });
    }
    assert.equal(
      opts.headers.Authorization,
      "token " + (process.env.KITE_LOGIN_KEY || "fixture") + ":temporary",
    );
    if (url.endsWith("/quote?i=NSE%3AEXAMPLE&i=NSE%3AABSENT"))
      return Response.json({
        status: "success",
        data: {
          "NSE:EXAMPLE": {
            last_price: 50,
            ohlc: { close: 40 },
            volume: 1000,
            irrelevant: "excluded",
          },
        },
      });
    if (url.endsWith("/quote/ltp?i=NSE%3AEXAMPLE"))
      return Response.json({
        status: "success",
        data: { "NSE:EXAMPLE": { instrument_token: 12 } },
      });
    if (url.includes("/instruments/historical/12/day?"))
      return Response.json({
        status: "success",
        data: {
          candles: [
            [
              Date.parse(new URL(url).searchParams.get("to")) -
                Date.parse(new URL(url).searchParams.get("from")) <
              20 * 86400000
                ? referenceDay + "T00:00:00+0530"
                : "2026-12-01T00:00:00+0530",
              22,
              25,
              20,
              23,
              400,
            ],
          ],
        },
      });
    assert.ok(
      [
        "https://api.kite.trade/portfolio/holdings",
        "https://api.kite.trade/portfolio/positions",
        "https://api.kite.trade/user/margins/equity",
      ].includes(url),
    );
    return Response.json({
      status: "success",
      data: url.endsWith("/equity")
        ? { available: { cash: 123, live_balance: 90 } }
        : url.endsWith("holdings")
          ? [row]
          : { net: [row, { ...row, quantity: 0 }] },
    });
  });
  assert.equal(
    (await req("view", "", "/", { origin: "https://other.invalid" })).code,
    403,
  );
  assert.equal((await req("view")).data, null);
  assert.equal((await req("market")).data, null);
  assert.equal((await req("news")).data, null);
  assert.equal((await req("history")).data, null);
  assert.equal((await req("universe")).data, null);
  assert.equal((await req("sweep")).data, null);
  assert.equal((await req("daily")).data, null);
  assert.equal((await req("watch-level")).data, null);
  assert.equal((await req("quotes")).data, null);
  assert.equal((await req("session")).data, null);
  assert.equal((await req("orders")).code, 400);
  const start = await req("start");
  const state = new URLSearchParams(
    new URL(start.data.url).searchParams.get("redirect_params"),
  ).get("state");
  assert.ok(state);
  const url = "/kite/callback?status=success&request_token=one&state=" + state;
  await req(null, start.cookie, url + "wrong");
  assert.equal(calls.length, 0);
  const denied = await req(null, start.cookie, url);
  assert.equal(denied.headers.Location, "/#kite-error");
  assert.equal(calls.length, 1);
  owner = "OWNER";
  const done = await req(null, start.cookie, url);
  const access = await req("session", done.cookie);
  assert.deepEqual(Object.keys(access.data), ["remaining"]);
  assert.ok(access.data.remaining > 0 && access.data.remaining <= 1800);
  assert.equal(done.headers.Location, "/#kite");
  assert.match(done.headers["Set-Cookie"], /Secure; HttpOnly; SameSite=Lax/);
  assert.ok(!done.cookie.includes("temporary"));
  const view = await req("view", done.cookie);
  assert.equal((await req("quotes", done.cookie)).code, 403);
  assert.equal(view.data.stableKey, undefined);
  process.env.GOLDEN_EGG_JOURNAL_SECRET = "independent-test-value".repeat(3);
  const independent = (await req("view", done.cookie)).data;
  assert.notEqual(view.data.journalKey, independent.stableKey);
  assert.equal(independent.journalKey, view.data.journalKey);
  delete process.env.GOLDEN_EGG_JOURNAL_SECRET;
  assert.equal((await req("history", done.cookie)).code, 403);
  process.env.KITE_HISTORY = "1";
  const levels = await req(
    "watch-level",
    done.cookie,
    undefined,
    {},
    "EXAMPLE",
    referenceDay,
  );
  assert.deepEqual(levels.data.reference, {
    date: referenceDay,
    high: 25,
    low: 20,
    midpoint: 22.5,
  });
  assert.equal(
    (await req("quotes", done.cookie, undefined, {}, ["NSE:BAD"])).code,
    400,
  );
  assert.equal(
    (await req("quotes", done.cookie, undefined, {}, Array(41).fill("SAMPLE")))
      .code,
    400,
  );
  const quotes = await req("quotes", done.cookie, undefined, {}, [
    "EXAMPLE",
    "ABSENT",
    "EXAMPLE",
  ]);
  assert.deepEqual(quotes.data.rows, [
    { symbol: "EXAMPLE", last: 50, previous: 40, volume: 1000, stamp: null },
  ]);
  assert.equal(
    (await req("history", done.cookie, undefined, {}, "bad name")).code,
    400,
  );
  assert.deepEqual(
    (await req("history", done.cookie, undefined, {}, "EXAMPLE")).data.rows,
    [["2026-12-01", 22, 23, 400]],
  );
  delete process.env.KITE_HISTORY;
  assert.equal(view.data.holdings[0].pending, 2);
  assert.equal(view.data.positions.length, 1);
  assert.equal(view.data.holdings[0].pnl, -14);
  assert.equal(view.data.balance, 90);
  assert.equal(Buffer.from(view.data.journalKey, "base64").length, 32);
  assert.equal(
    (await req("view", done.cookie)).data.journalKey,
    view.data.journalKey,
  );
  assert.equal((await req("clear", done.cookie)).cookie, "__Host-egg=");
  process.env.KITE_LOGIN_KEY = "replacement";
  assert.equal((await req("start")).code, 503);
  process.env.KITE_LOGIN_SECRET = "different-test-secret";
  assert.equal((await req("session", done.cookie)).data, null);
  const fresh = await req("start");
  const options = new URL(fresh.data.url).searchParams;
  assert.equal(options.get("api_key"), "replacement");
  const swapped = await req(
    null,
    fresh.cookie,
    "/kite/callback?status=success&request_token=two&" +
      options.get("redirect_params"),
  );
  assert.equal(
    (await req("view", swapped.cookie)).data.journalKey,
    view.data.journalKey,
  );
  process.env.GOLDEN_EGG_JOURNAL_SECRET = "independent-test-value".repeat(3);
  assert.equal(
    (await req("view", swapped.cookie)).data.stableKey,
    independent.stableKey,
  );
  delete process.env.KITE_LOGIN_KEY;
  delete process.env.KITE_LOGIN_SECRET;
  delete process.env.GOLDEN_EGG_JOURNAL_SECRET;
  process.env.KITE_USER_ID = "CHANGED";
  assert.equal((await req("session", done.cookie)).data, null);
  assert.equal((await req("view", done.cookie)).data, null);
  process.env.VERCEL_ENV = "preview";
  assert.equal((await req("view")).code, 403);
});
