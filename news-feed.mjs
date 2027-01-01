import { SaxesParser } from "saxes";
// One immutable endpoint per channel. Never accept a URL or a symbol from the caller.
export const channels = [
  ["SEBI", "https://www.sebi.gov.in/sebirss.xml"],
  ["PIB", "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3&reg=3"],
  ["RBI releases", "https://rbi.org.in/pressreleases_rss.xml"],
  ["RBI notices", "https://rbi.org.in/notifications_rss.xml"],
  ["RBI speeches", "https://rbi.org.in/speeches_rss.xml"],
  ["RBI publications", "https://rbi.org.in/Publication_rss.xml"],
  [
    "Federal Reserve",
    "https://www.federalreserve.gov/feeds/press_monetary.xml",
  ],
  ["ECB", "https://www.ecb.europa.eu/rss/press.html"],
  ["EIA analysis", "https://www.eia.gov/rss/todayinenergy.xml"],
  ["EIA releases", "https://www.eia.gov/rss/press_rss.xml"],
  ["Infosys", "https://www.infosys.com/investors.xml"],
];
function stamp(s) {
  const d = s?.trim();
  if (!d) return {};
  if (/^\d{1,2} [a-z]{3}, \d{4} \+0530$/i.test(d)) {
    const time = Date.parse(d.slice(0, -6) + " UTC");
    return Number.isFinite(time)
      ? { day: new Date(time).toISOString().slice(0, 10) }
      : {};
  }
  if (!/\d\d:\d\d/.test(d) || !/(GMT|UTC|EST|EDT|Z|[+-]\d\d:?\d\d)$/i.test(d))
    return {};
  const ms = Date.parse(d);
  return Number.isFinite(ms) ? { time: new Date(ms).toISOString() } : {};
}
export function parseFeed(xml, [name, url]) {
  const p = new SaxesParser(),
    items = [],
    seen = new Set(),
    stack = [];
  let item = null,
    skipped = 0;
  const domain = new URL(url).hostname.replace(/^www\./, "");
  p.on("doctype", () => {
    throw Error("Unsupported declaration");
  });
  p.on("opentag", (tag) => {
    stack.push(tag.name);
    if (stack.length > 30) throw Error();
    if (stack.join("/") === "rss/channel/item")
      item = { title: "", link: "", pubDate: "" };
  });
  function append(txt) {
    const k = stack.at(-1);
    if (item && stack.length === 4 && Object.hasOwn(item, k)) item[k] += txt;
  }
  p.on("text", append);
  p.on("cdata", append);
  p.on("closetag", () => {
    if (stack.pop() !== "item" || !item) return;
    const { title, link, pubDate } = item;
    item = null;
    try {
      if (!link.trim()) throw Error();
      const target = new URL(link.trim(), url);
      const valid = [domain, "www." + domain];
      if (name === "Infosys")
        valid.push("www.infosysbpm.com", "www.infosyspublicservices.com");
      if (
        !valid.includes(target.hostname) ||
        target.port ||
        target.username ||
        target.password ||
        !["http:", "https:"].includes(target.protocol) ||
        !title.trim() ||
        title.length > 700 ||
        link.length > 2048
      )
        throw Error();
      target.protocol = "https:";
      const text = title.replace(/\s+/g, " ").trim();
      if (name === "PIB" && /[\u0900-\u097F]/.test(text)) throw Error();
      const id = target.href + " " + text;
      if (seen.has(id)) return;
      seen.add(id);
      const when = stamp(pubDate);
      if (when.time && Date.parse(when.time) > Date.now() + 60000)
        throw Error();
      items.push({ title: text, link: target.href, ...when });
    } catch {
      skipped++;
    }
  });
  p.write(xml).close();
  if (!items.length) throw Error("No eligible items");
  return {
    name,
    url,
    items: items.slice(0, 60),
    skipped: skipped + Math.max(0, items.length - 60),
    checked: new Date().toISOString(),
  };
}
async function get(channel) {
  const r = await fetch(channel[1], {
    redirect: "error",
    signal: AbortSignal.timeout(6000),
    headers: { Accept: "application/rss+xml, application/xml, text/xml" },
  });
  if (!r.ok || !r.body || r.headers.get("content-type")?.includes("text/html"))
    throw Error();
  const parts = [];
  let size = 0;
  for await (const chunk of r.body) {
    size += chunk.length;
    if (size > 750000) throw Error();
    parts.push(chunk);
  }
  const bytes = Buffer.concat(parts);
  return parseFeed(
    new TextDecoder(
      /ISO-8859-1/i.test(bytes.subarray(0, 120).toString())
        ? "windows-1252"
        : "utf-8",
      { fatal: true },
    ).decode(bytes),
    channel,
  );
}
let pending,
  until = 0;
export function news() {
  if (!pending || Date.now() > until) {
    until = Date.now() + 15 * 60000;
    pending = Promise.all(
      channels.map((c) =>
        get(c).catch(() => ({
          name: c[0],
          url: c[1],
          items: [],
          unavailable: true,
          checked: new Date().toISOString(),
        })),
      ),
    );
  }
  return pending;
}
