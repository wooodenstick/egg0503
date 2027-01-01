const fxUrl =
  "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml";
const oilUrl =
  "https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WCESTUS1&f=W";
function verify(rows) {
  if (
    rows.length < 26 ||
    rows.some(
      ([d, v], i) =>
        !(v > 0 && Number.isFinite(v)) ||
        new Date(d).toISOString().slice(0, 10) !== d ||
        d > new Date().toISOString().slice(0, 10) ||
        (i && d <= rows[i - 1][0]),
    )
  )
    throw Error("Invalid observations");
  return rows.slice(-100);
}
export function currency(xml) {
  if (!xml.includes("European Central Bank")) throw Error();
  const usd = [],
    inr = [];
  for (const [, date, block] of xml.matchAll(
    /<Cube\s+time=['"]([\d-]+)['"]>([\s\S]*?)<\/Cube>/g,
  )) {
    const rates = Object.fromEntries(
      Array.from(
        block.matchAll(/currency=['"](\w+)['"]\s+rate=['"]([\d.]+)['"]/g),
        (m) => [m[1], Number(m[2])],
      ),
    );
    usd.push([date, rates.USD]);
    inr.push([date, rates.INR]);
  }
  return { usd: verify(usd.reverse()), inr: verify(inr.reverse()) };
}
export function inventory(html) {
  if (!html.includes("Weekly U.S. Ending Stocks excluding SPR of Crude Oil"))
    throw Error();
  const rows = [];
  for (const [, year, block] of html.matchAll(
    /(\d{4})-[A-Z][a-z]{2}<\/td>([\s\S]*?)<\/tr>/g,
  )) {
    for (const [, month, day, n] of block.matchAll(
      /(\d\d)\/(\d\d)&nbsp;<\/td>\s*<td class='B3'>([\d,]+)/g,
    ))
      rows.push([
        year + "-" + month + "-" + day,
        Number(n.replaceAll(",", "")),
      ]);
  }
  const release = html.match(/>Release Date: (\d+)\/(\d+)\/(\d{4})/);
  if (!release) throw Error();
  return {
    oil: verify(rows),
    release:
      release[3] +
      "-" +
      release[1].padStart(2, "0") +
      "-" +
      release[2].padStart(2, "0"),
  };
}
async function read(url, parse) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!res.ok) throw Error();
  return parse(await res.text());
}
let cache;
export async function market() {
  if (cache && Date.now() - cache.time < 1800000) return cache.data;
  const [fx, stocks] = await Promise.all([
    read(fxUrl, currency).catch(() => null),
    read(oilUrl, inventory).catch(() => null),
  ]);
  const data = { ...fx, ...stocks };
  if (fx && stocks) cache = { time: Date.now(), data };
  return data;
}
