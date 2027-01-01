import React, { useState } from "react";
import type { Book, PortfolioSnapshot } from "./portfolio";
import { checks } from "./portfolio";
import { istDay } from "./Journal";
export type Item = { title: string; link: string; time?: string; day?: string };
export type Channel = {
  name: string;
  url: string;
  items: Item[];
  unavailable?: boolean;
  checked: string;
  skipped?: number;
};
const stamp = (time: string) =>
  new Date(time).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " IST";
export const recent = (i: Item) =>
  !!i.time &&
  Date.now() - Date.parse(i.time) <= 72 * 3600000 &&
  Date.now() >= Date.parse(i.time);
const display = (i: Item) =>
  i.time
    ? stamp(i.time)
    : i.day
      ? i.day + " · date only"
      : "Publication time unavailable";
export const researchAllowed = (c: Channel) =>
  c.name === "PIB" || c.name.startsWith("EIA");
function dayOf(i: Item) {
  return i.time
    ? new Date(Date.parse(i.time) + 19800000).toISOString().slice(0, 10)
    : (i.day ?? "");
}
const sort = (a: Item, b: Item) =>
  dayOf(b).localeCompare(dayOf(a)) ||
  (b.time ?? "").localeCompare(a.time ?? "");
export function Brief({
  s,
  book,
  channels,
  open,
}: {
  s?: PortfolioSnapshot;
  book?: Book;
  channels: Channel[];
  open: (n: string) => void;
}) {
  const day = istDay(),
    latest =
      book?.notes.filter(
        (n, i, ns) => ns.findIndex((x) => x.security === n.security) === i,
      ) ?? [];
  const flags = latest.flatMap((n) => {
    const h = s?.holdings.find(
      (x) => [x.venue, x.symbol, x.product].join("|") === n.security,
    );
    const c = checks(n, h?.last ?? null, day);
    const review = book?.reviews.find((x) => x.entry === n.id);
    const reason =
      !h || n.quantity !== h.quantity
        ? "Reconcile quantity"
        : c.breached
          ? "At or below price floor"
          : c.over
            ? "Review budget"
            : c.due &&
                (!review ||
                  review.result === "Unresolved" ||
                  review.process === "Unassessed" ||
                  new Date(review.created).toLocaleDateString("sv-SE", {
                    timeZone: "Asia/Kolkata",
                  }) < n.due)
              ? "Review due"
              : !h.last
                ? "Price missing"
                : "";
    return reason ? [n.symbol + " · " + reason] : [];
  });
  const due = (book?.investigations ?? []).filter(
    (x) =>
      x.due <= day &&
      x.action === "Investigate" &&
      !book?.investigations?.some((y) => y.supersedes === x.id),
  );
  const ok = channels.filter((x) => x.items.length);
  const current = ok.flatMap((c) => c.items.filter(recent)).length;
  return (
    <div className="brief">
      <div>
        <small>{day} · India</small>
        <button onClick={() => open("Portfolio")}>
          {!book
            ? "Journal pending"
            : flags.length
              ? flags.slice(0, 3).join(" / ")
              : latest.length + " current plans · no recorded threshold due"}
        </button>
      </div>
      <div>
        <small>Notebook</small>
        <button onClick={() => open("Notebook")}>
          {due.length} cases due · {book?.watch?.length ?? 0} watched
        </button>
      </div>
      <div>
        <small>Newsroom · 72 hours</small>
        <button onClick={() => open("Newsroom")}>
          {channels.length
            ? current +
              " timed items · " +
              ok.length +
              "/" +
              channels.length +
              " feeds readable"
            : "Check coverage"}{" "}
          ↗
        </button>
      </div>
    </div>
  );
}
export function Reader({
  channels,
  busy,
}: {
  channels: Channel[];
  busy: boolean;
}) {
  const [name, choose] = useState(""),
    [filter, set] = useState("All dates"),
    [q, find] = useState(""),
    [limit, more] = useState(14);
  const rows = channels
    .flatMap((c) => c.items.map((item) => ({ ...item, c })))
    .filter(
      (i) =>
        (!name || name === i.c.name) &&
        (filter === "All dates" ||
          (filter === "Last 72 hours" && recent(i)) ||
          (filter === "Date only" && !!i.day) ||
          (filter === "Undated" && !i.time && !i.day)) &&
        i.title.toLowerCase().includes(q.toLowerCase().trim()),
    )
    .sort(sort);
  const day = istDay();
  const lead = rows.find(
    (i) =>
      recent(i) ||
      (i.day &&
        i.day <= day &&
        Date.parse(day) - Date.parse(i.day) <= 86400000),
  );
  const changed = (i: Item) =>
    rows.some((x) => x.link === i.link && x.title !== i.title);
  return (
    <section className="folio">
      <small>The newsroom / Private reader</small>
      {lead ? (
        <div className="newslead">
          <small>
            {lead.c.name} · {display(lead)}
          </small>
          <h2>
            <a target="_blank" rel="noreferrer" href={lead.link}>
              {lead.title} ↗
            </a>
          </h2>
        </div>
      ) : (
        <h2>
          {busy
            ? "Reading the feeds…"
            : rows.length
              ? "The archive"
              : "From the source"}
        </h2>
      )}
      <details open={channels.length === 0}>
        <summary>
          Coverage · {channels.filter((c) => c.items.length).length} of{" "}
          {channels.length} feeds readable {busy ? "· refreshing" : ""}
        </summary>
        {!busy && !channels.length && (
          <p>Feeds unavailable. Refresh or sign in again.</p>
        )}
        <p>
          Publication times appear in India time where supplied. A missing feed
          can hide important events. Refresh on demand. Successful and failed
          requests may be cached for 15 minutes.
        </p>
        {channels.map((c) => (
          <div className="tickerline" key={c.name}>
            <a href={c.url} rel="noreferrer" target="_blank">
              {c.name} ↗
            </a>
            <span>
              {c.unavailable
                ? "Unavailable"
                : c.items.length +
                  " items" +
                  (c.skipped ? " · " + c.skipped + " excluded" : "") +
                  (c.items.some(recent)
                    ? ""
                    : c.items.some((i) => i.time)
                      ? " · no recent timed item"
                      : " · times unknown")}
            </span>
            <span>Checked {stamp(c.checked)}</span>
          </div>
        ))}
        <p>
          SEBI, RBI, ECB, Federal Reserve and Infosys are reading sources. Only
          eligible first-party PIB and EIA material can inform contextual
          research. No headline implies a verified price impact. Publication
          gaps and revisions between refreshes may be missed.
        </p>
        <p>
          External reading ·{" "}
          <a
            href="https://www.livemint.com/static/rss"
            target="_blank"
            rel="noreferrer"
          >
            Mint
          </a>{" "}
          ·{" "}
          <a href="https://pulse.zerodha.com/" target="_blank" rel="noreferrer">
            Pulse
          </a>{" "}
          ·{" "}
          <a href="https://rbi.org.in/rss" target="_blank" rel="noreferrer">
            RBI
          </a>{" "}
          ·{" "}
          <a
            href="https://www.business-standard.com/rss-feeds/listing"
            target="_blank"
            rel="noreferrer"
          >
            Business Standard
          </a>
        </p>
      </details>
      <div className="readerfilter" onChange={() => more(14)}>
        <label>
          Publication
          <select value={name} onChange={(e) => choose(e.target.value)}>
            <option value="">All sources</option>
            {channels.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <label>
          Time
          <select value={filter} onChange={(e) => set(e.target.value)}>
            {["All dates", "Last 72 hours", "Date only", "Undated"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Find in headlines
          <input
            type="search"
            value={q}
            onChange={(e) => find(e.target.value)}
            placeholder="Company or subject"
          />
        </label>
      </div>
      <p>
        {rows.length} matching items.{" "}
        {rows.length > 0 && !lead
          ? "No matching timed release in the past 72 hours."
          : ""}{" "}
        Date-only items have no intraday order. Undated items appear last.
      </p>
      {rows
        .filter((x) => x !== lead)
        .slice(0, limit)
        .map((i) => (
          <article className="dispatch" key={i.c.name + i.link + i.title}>
            <div>
              <small>{i.c.name}</small>
              <small>{display(i)}</small>
              {changed(i) && <small>Headline variants · verify original</small>}
            </div>
            <h3>
              <a target="_blank" rel="noreferrer" href={i.link}>
                {i.title} ↗
              </a>
            </h3>
          </article>
        ))}
      {rows.length > limit + (lead ? 1 : 0) && (
        <button onClick={() => more(limit + 20)}>Read more ↓</button>
      )}
    </section>
  );
}
