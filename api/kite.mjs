import { market } from "../market-feed.mjs";
import { news } from "../news-feed.mjs";
import { completedCutoff, instruments } from "../universe.mjs";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
  hkdfSync,
} from "node:crypto";
const origin = "https://egg0503.vercel.app";
const name = "__Host-egg";
const now = () => Math.floor(Date.now() / 1000);
function seal(data, key) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv);
  return Buffer.concat([
    iv,
    cipher.update(JSON.stringify(data)),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64url");
}
function open(header, key) {
  try {
    const value = header
      ?.split(/;\s*/)
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1);
    const raw = Buffer.from(value, "base64url"),
      cipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    cipher.setAuthTag(raw.subarray(-16));
    const data = JSON.parse(
      Buffer.concat([cipher.update(raw.subarray(12, -16)), cipher.final()]),
    );
    if (data.exp > now()) return data;
  } catch {}
  return {};
}
async function broker(path, options) {
  const r = await fetch("https://api.kite.trade" + path, {
    ...options,
    headers: { "X-Kite-Version": "3", ...options.headers },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw Object.assign(Error(), { http: r.status });
  const reply = await r.json();
  if (reply.status !== "success") throw Error();
  return reply.data;
}
function row(x) {
  if (
    ![x.tradingsymbol, x.exchange, x.product].every(
      (v) => typeof v === "string",
    ) ||
    !Number.isInteger(x.quantity) ||
    !Number.isFinite(x.average_price)
  )
    throw Error();
  return {
    symbol: x.tradingsymbol,
    venue: x.exchange,
    product: x.product,
    quantity: x.quantity,
    average: x.average_price,
    previousClose:
      Number.isFinite(x.close_price) && x.close_price > 0
        ? x.close_price
        : null,
    last:
      Number.isFinite(x.last_price) && x.last_price > 0 ? x.last_price : null,
    pnl: Number.isFinite(x.pnl) ? x.pnl : null,
    pledged: Number.isSafeInteger(x.collateral_quantity)
      ? x.collateral_quantity
      : null,
  };
}
export default async function kite(req, res) {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (code, data) => res.status(code).json(data);
  const redirect = (hash) => {
    res.setHeader("Location", "/#" + hash);
    res.status(303).end();
  };
  const post = req.method === "POST";
  if (
    req.headers.host !== new URL(origin).host ||
    process.env.VERCEL_ENV !== "production"
  )
    return send(403, null);
  if (
    post &&
    (req.headers.origin !== origin ||
      req.headers["content-type"]?.split(";")[0] !== "application/json")
  )
    return send(403, null);
  if (!post && req.method !== "GET") return send(405, null);
  const env = (k) => process.env[k]?.trim();
  // New logins must never replace the original journal derivation input.
  const legacySecret = env("KITE_API_SECRET"),
    alternate = Boolean(env("KITE_LOGIN_KEY") || env("KITE_LOGIN_SECRET")),
    api_key = alternate ? env("KITE_LOGIN_KEY") : env("KITE_API_KEY"),
    secret = alternate ? env("KITE_LOGIN_SECRET") : legacySecret,
    owner = env("KITE_USER_ID")?.toUpperCase();
  const action = req.body?.action;
  const cookie = (value, seconds) =>
    res.setHeader(
      "Set-Cookie",
      name +
        "=" +
        value +
        "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=" +
        seconds,
    );
  if (post && action === "clear") {
    cookie("", 0);
    return send(200, null);
  }
  if (!api_key || !secret || !owner || !legacySecret) {
    return post
      ? send(503, { detail: "Private access awaits Zerodha Personal setup." })
      : redirect("kite-error");
  }
  const key = hkdfSync(
    "sha256",
    secret,
    api_key,
    origin + "/private-session/v1",
    32,
  );
  const session = open(req.headers.cookie, key);
  if (post && action === "start") {
    const state = randomBytes(32).toString("hex");
    cookie(seal({ state, exp: now() + 300 }, key), 300);
    const args = new URLSearchParams({
      v: "3",
      api_key,
      redirect_params: new URLSearchParams({ state }).toString(),
    });
    return send(200, { url: "https://kite.zerodha.com/connect/login?" + args });
  }
  if (!post) {
    const params = new URL(req.url, origin).searchParams;
    if (!session.state || params.get("state") !== session.state)
      return redirect("kite-error");
    cookie("", 0);
    const code = params.get("request_token");
    if (!code || params.get("status") !== "success")
      return redirect("kite-error");
    try {
      const checksum = createHash("sha256")
        .update(api_key + code + secret)
        .digest("hex");
      const user = await broker("/session/token", {
        method: "POST",
        body: new URLSearchParams({ api_key, request_token: code, checksum }),
      });
      if (
        user.api_key !== api_key ||
        user.user_id !== owner ||
        !user.access_token
      )
        throw Error();
      cookie(
        seal(
          { owner, api_key, token: user.access_token, exp: now() + 1800 },
          key,
        ),
        1800,
      );
      return redirect("kite");
    } catch {
      return redirect("kite-error");
    }
  }
  if (
    ![
      "history",
      "quotes",
      "market",
      "view",
      "session",
      "news",
      "universe",
      "sweep",
      "daily",
      "watch-level",
    ].includes(action)
  )
    return send(400, null);
  if (!session.token || session.owner !== owner || session.api_key !== api_key)
    return send(200, null);
  const historyEnabled = process.env.KITE_HISTORY === "1";
  if (action === "news" || action === "market") {
    const result = await (action === "news" ? news() : market());
    return send(200, session.exp > now() ? result : null);
  }
  if (action === "universe") {
    if (!historyEnabled) return send(403, null);
    try {
      const result = await instruments({
        Authorization: "token " + api_key + ":" + session.token,
      });
      return send(200, session.exp > now() ? result : null);
    } catch (e) {
      return send([401, 403, 429].includes(e.http) ? e.http : 502, null);
    }
  }
  if (action === "quotes" || action === "sweep") {
    if (!historyEnabled) return send(403, null);
    const names = req.body.symbols;
    if (
      !Array.isArray(names) ||
      !names.length ||
      names.length > (action === "sweep" ? 160 : 40) ||
      names.some((x) => typeof x !== "string" || !/^[A-Z0-9&-]{1,24}$/.test(x))
    )
      return send(400, null);
    const ids = [...new Set(names)];
    const headers = { Authorization: "token " + api_key + ":" + session.token };
    try {
      const query = new URLSearchParams(ids.map((x) => ["i", "NSE:" + x]));
      const data = await broker("/quote?" + query, { headers });
      if (session.exp <= now()) return send(401, null);
      const rows = ids.flatMap((symbol) => {
        const q = data["NSE:" + symbol];
        if (
          !Number.isFinite(q?.last_price) ||
          q.last_price <= 0 ||
          !Number.isFinite(q.ohlc?.close) ||
          q.ohlc.close <= 0
        )
          return [];
        return [
          {
            symbol,
            last: q.last_price,
            previous: q.ohlc.close,
            volume: Number.isSafeInteger(q.volume) ? q.volume : null,
            stamp: typeof q.timestamp === "string" ? q.timestamp : null,
          },
        ];
      });
      return send(200, { rows, checked: new Date().toISOString() });
    } catch (e) {
      return send([401, 403, 429].includes(e.http) ? e.http : 502, null);
    }
  }
  if (action === "history" || action === "daily" || action === "watch-level") {
    if (!historyEnabled) return send(403, null);
    const symbol = req.body.symbol;
    if (
      action !== "daily" &&
      (typeof symbol !== "string" || !/^[A-Z0-9&-]{1,24}$/.test(symbol))
    )
      return send(400, null);
    const reference = req.body.reference;
    if (
      action === "watch-level" &&
      reference !== undefined &&
      (typeof reference !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(reference))
    )
      return send(400, null);
    const headers = { Authorization: "token " + api_key + ":" + session.token };
    try {
      const id = "NSE:" + symbol;
      const quotes =
        action === "daily"
          ? null
          : await broker("/quote/ltp?i=" + encodeURIComponent(id), {
              headers,
            });
      const token =
        action === "daily" ? req.body.token : quotes[id]?.instrument_token;
      if (!Number.isSafeInteger(token) || token <= 0) return send(404, null);
      // The daily scanner allows today's bar after the closing session buffer.
      const day = (n) =>
        new Date(Date.now() + 19800000 - n * 86400000)
          .toISOString()
          .slice(0, 10);
      const cutoff = action === "history" ? day(1) : completedCutoff();
      const recentFrom = day(14);
      const from =
        action === "watch-level"
          ? reference && reference < recentFrom && reference >= day(420)
            ? reference
            : recentFrom
          : day(420);
      const { candles } = await broker(
        "/instruments/historical/" +
          token +
          "/day?from=" +
          from +
          "&to=" +
          cutoff,
        { headers },
      );
      if (session.exp <= now() || !Array.isArray(candles)) throw Error();
      if (action === "watch-level") {
        const valid = candles
          .flatMap(([date, , high, low, , volume]) => {
            const sessionDate =
              typeof date === "string" ? date.slice(0, 10) : "";
            if (
              !/^\d{4}-\d{2}-\d{2}$/.test(sessionDate) ||
              sessionDate > cutoff ||
              sessionDate < from ||
              !Number.isFinite(high) ||
              !Number.isFinite(low) ||
              low <= 0 ||
              high < low ||
              !Number.isFinite(volume) ||
              volume <= 0
            )
              return [];
            return [
              {
                date: sessionDate,
                high,
                low,
                midpoint: low + (high - low) / 2,
              },
            ];
          })
          .sort((a, b) => a.date.localeCompare(b.date));
        return send(200, {
          cutoff,
          latest: valid.filter((x) => x.date >= recentFrom).at(-1) ?? null,
          reference: reference
            ? (valid.find((x) => x.date === reference) ?? null)
            : null,
        });
      }
      return send(200, {
        cutoff,
        rows: candles.map(([date, open, high, low, close, volume]) => [
          date.slice(0, 10),
          open,
          close,
          volume,
        ]),
        bars: candles
          .filter(
            ([date]) => typeof date === "string" && date.slice(0, 10) <= cutoff,
          )
          .map(([date, open, high, low, close, volume]) => [
            date.slice(0, 10),
            open,
            high,
            low,
            close,
            volume,
          ]),
      });
    } catch (e) {
      return send([401, 403, 429].includes(e.http) ? e.http : 502, null);
    }
  }
  if (action === "session")
    return send(200, { remaining: session.exp - now() });
  try {
    const headers = { Authorization: "token " + api_key + ":" + session.token };
    const [holdings, positions, funds] = await Promise.all([
      broker("/portfolio/holdings", { headers }),
      broker("/portfolio/positions", { headers }),
      broker("/user/margins/equity", { headers }).catch(() => null),
    ]);
    if (session.exp <= now()) throw Error();
    return send(200, {
      historyEnabled,
      ...(env("GOLDEN_EGG_JOURNAL_SECRET")?.length >= 32
        ? {
            stableKey: Buffer.from(
              hkdfSync(
                "sha256",
                env("GOLDEN_EGG_JOURNAL_SECRET"),
                owner,
                origin + "/journal/v2",
                32,
              ),
            ).toString("base64"),
          }
        : {}),
      journalKey: Buffer.from(
        hkdfSync("sha256", legacySecret, owner, origin + "/journal/v1", 32),
      ).toString("base64"),
      balance: Number.isFinite(funds?.available?.live_balance)
        ? funds.available.live_balance
        : null,
      rawCash: Number.isFinite(funds?.available?.cash)
        ? funds.available.cash
        : null,
      holdings: holdings.map((x) => {
        if (!Number.isInteger(x.t1_quantity)) throw Error();
        return { ...row(x), pending: x.t1_quantity };
      }),
      positions: positions.net.map(row).filter((x) => x.quantity !== 0),
      asOf:
        new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) +
        " IST",
      remaining: session.exp - now(),
    });
  } catch {
    cookie("", 0);
    return send(502, {
      detail: "Portfolio unavailable. Sign in to Kite again.",
    });
  }
}
