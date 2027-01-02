import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Intelligence } from "./Intelligence";
import type { Book, PortfolioSnapshot } from "./portfolio";
import { Brief, Reader, recent, researchAllowed, type Channel } from "./Reader";
import { Research } from "./ResearchDesk";
import { describe, type Security } from "./studies";
import { Market } from "./Markets";
import { Guide } from "./Guide";
import { Today } from "./Today";
import { selectFeed, type Feed } from "./market";
import archive from "./observations.json";
import "./live.css";
async function call(action: string) {
  const r = await fetch("/api/kite", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
  if (!r.ok) throw Error();
  return r.json();
}
const sections = [
  "Today",
  "Markets",
  "Discovery",
  "Newsroom",
  "Research",
  "Portfolio",
  "Notebook",
  "Guide",
];
function Edition() {
  const [section, set] = useState(
    sections.find((x) => "#" + x.toLowerCase() === location.hash) ?? "Today",
  );
  const [channels, receive] = useState<Channel[]>([]),
    [reading, read] = useState(true),
    [stocks, updateStocks] = useState<Security[]>([]),
    [book, journal] = useState<Book>();
  React.useEffect(() => {
    const follow = () =>
      set(
        sections.find((x) => "#" + x.toLowerCase() === location.hash) ??
          "Today",
      );
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  function open(x: string) {
    history.replaceState(null, "", "#" + x.toLowerCase());
    set(x);
  }
  async function headlines() {
    read(true);
    const data = await call("news").catch(() => null);
    receive(Array.isArray(data) ? data : []);
    read(false);
  }
  const [s, hold] = useState<PortfolioSnapshot>(),
    [state, status] = useState("Loading holdings…");
  const [feed, update] = useState(() => selectFeed(archive as Feed, {})),
    [pending, wait] = useState(true);
  const [error, message] = useState("");
  async function refresh() {
    wait(true);
    const data = (await call("market").catch(() => null)) ?? {};
    update((previous) => selectFeed(previous.data, data));
    wait(false);
  }
  async function account() {
    status("Loading holdings…");
    try {
      const result = await call("view");
      if (!result?.holdings) throw Error();
      hold(result);
      status("");
    } catch {
      hold(undefined);
      journal(undefined);
      status("Kite unavailable. Sign in again to refresh holdings.");
    }
  }
  useEffect(() => {
    void headlines();
    void refresh();
    void account();
    let last = Date.now();
    const resume = () => {
      if (Date.now() - last > 15 * 60000) {
        last = Date.now();
        void headlines();
        void refresh();
      }
    };
    window.addEventListener("egg-active", resume);
    return () => window.removeEventListener("egg-active", resume);
  }, []);
  const context = React.useMemo(
    () => ({
      symbols: Object.fromEntries(
        stocks.map((x) => {
          const d = describe(x.bars);
          return [
            x.symbol,
            [
              x.origin,
              d.date,
              d.pattern,
              "20-session change " + d.month.toFixed(2) + "%",
              "volume " + d.volume.toFixed(2) + "× prior median",
              d.drawdown != null
                ? "from 252-session closing high " + d.drawdown.toFixed(2) + "%"
                : "252-session high unavailable",
            ].join(" · "),
          ];
        }),
      ),
      edition:
        channels.filter((c) => !c.unavailable).length +
        " of " +
        channels.length +
        " feeds readable · FX through " +
        feed.data.inr.at(-1)![0] +
        " · crude inventory release " +
        feed.data.release,
      headlines: channels
        .filter(researchAllowed)
        .flatMap((c) =>
          c.items
            .filter(recent)
            .map(
              (i) => c.name + " · " + i.time + " · " + i.title + " · " + i.link,
            ),
        ),
    }),
    [stocks, channels, feed],
  );
  async function exit() {
    try {
      await call("clear");
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("egg-private");
        channel.postMessage("clear");
        channel.close();
      }
      window.dispatchEvent(new Event("egg-signout"));
    } catch {
      message("Sign-out failed. Please retry.");
    }
  }
  return (
    <main className="edition">
      <div className="strip">
        <span>Private edition · India</span>
        <button aria-label="Sign out of Golden Egg" onClick={exit}>
          Sign out ↗
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <h1>Golden Egg</h1>
      <nav className="desk">
        {sections.map((x) => (
          <button key={x} aria-pressed={section === x} onClick={() => open(x)}>
            {x}
          </button>
        ))}
        <button
          disabled={reading || pending || state.startsWith("Loading")}
          onClick={() => {
            void headlines();
            void refresh();
            void account();
          }}
        >
          Refresh ↻
        </button>
      </nav>
      <small role="status">{state || "Kite snapshot · " + s?.asOf}</small>
      {section === "Today" && <Today snapshot={s} book={book} open={open} />}
      <div hidden={section !== "Markets"}>
        <Brief {...{ s, book, channels, open }} />
        <Market {...{ s, feed, pending }} />
      </div>
      <div hidden={section !== "Newsroom"}>
        <Reader channels={channels} busy={reading} />
      </div>
      <div hidden={section !== "Research"}>
        <Research stocks={stocks} update={updateStocks} s={s} book={book} />
      </div>
      {section === "Guide" && <Guide open={open} />}
      <div
        hidden={
          section !== "Portfolio" &&
          section !== "Notebook" &&
          section !== "Discovery"
        }
      >
        {s ? (
          <Intelligence
            s={{ ...s, context }}
            notebook={section === "Notebook"}
            discovery={section === "Discovery"}
            onBook={journal}
          />
        ) : (
          <p>{state}</p>
        )}
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Edition />);
