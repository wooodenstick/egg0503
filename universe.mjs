import { gunzipSync } from "node:zlib";

export function completedCutoff(time = Date.now()) {
  const indianTime = new Date(time + 19800000);
  if (indianTime.getUTCHours() * 60 + indianTime.getUTCMinutes() < 16 * 60 + 15)
    indianTime.setUTCDate(indianTime.getUTCDate() - 1);
  return indianTime.toISOString().slice(0, 10);
}
function fields(line) {
  let result = [],
    part = "",
    quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        part += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      result.push(part.trim());
      part = "";
    } else part += c;
  }
  if (quoted) throw Error();
  return [...result, part.trim()];
}
export function universe(text) {
  const [first, ...lines] = text.trim().split(/\r?\n/);
  const header = fields(first);
  if (
    ![
      "instrument_token",
      "tradingsymbol",
      "name",
      "instrument_type",
      "exchange",
      "segment",
      "lot_size",
    ].every((k) => header.includes(k))
  )
    throw Error();
  const equities = [],
    indices = [],
    seen = new Set();
  let excluded = 0;
  for (const l of lines) {
    if (!l.trim()) continue;
    const cols = fields(l);
    if (cols.length !== header.length) throw Error();
    const val = (k) => cols[header.indexOf(k)];
    if (val("exchange") !== "NSE") continue;
    const symbol = val("tradingsymbol"),
      token = Number(val("instrument_token"));
    if (!Number.isSafeInteger(token) || token <= 0) throw Error();
    if (
      val("segment") === "INDICES" &&
      /^NIFTY (50|BANK|AUTO|IT|METAL|FMCG|PHARMA|REALTY|ENERGY|MEDIA|PSU BANK|FIN SERVICE|OIL & GAS|HEALTHCARE)$/.test(
        symbol,
      )
    ) {
      indices.push({ symbol, token });
      continue;
    }
    if (val("instrument_type") !== "EQ" || val("segment") !== "NSE") continue;
    if (
      val("lot_size") !== "1" ||
      !/^[A-Z0-9&-]{1,24}$/.test(symbol) ||
      /-(BE|BZ|SM|ST|RE\d*|IV|RR|IT|GB|GS|SG|TB|N\d+)$/.test(symbol) ||
      /ETF|BEES$|^SGB\d|^LIQUID/.test(symbol) ||
      /\b(ETF|MUTUAL FUND|REIT|INVIT|SOVEREIGN GOLD|EXCHANGE TRADED)\b/i.test(
        val("name"),
      ) ||
      seen.has(symbol)
    ) {
      excluded++;
      continue;
    }
    seen.add(symbol);
    equities.push({ symbol, token });
  }
  if (!equities.length) throw Error();
  return { equities, indices, excluded };
}
export async function instruments(headers) {
  const r = await fetch("https://api.kite.trade/instruments/NSE", {
    headers: { ...headers, "X-Kite-Version": "3" },
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Object.assign(Error(), { http: r.status });
  const b = Buffer.from(await r.arrayBuffer());
  return universe(
    (b[0] === 31 && b[1] === 139
      ? gunzipSync(b, { maxOutputLength: 16000000 })
      : b
    ).toString("utf8"),
  );
}
