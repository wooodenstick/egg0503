import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Intelligence } from "./Intelligence";
import type { PortfolioSnapshot } from "./portfolio";
import { Market } from "./Markets";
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
function Edition() {
  const [section, set] = useState(
    location.hash === "#portfolio" ? "Portfolio" : "Markets",
  );
  const [s, hold] = useState<PortfolioSnapshot>(),
    [state, status] = useState("Loading holdings…");
  const [feed, update] = useState(() => selectFeed(archive as Feed, {})),
    [pending, wait] = useState(true);
  const [error, message] = useState("");
  async function refresh() {
    wait(true);
    update(
      selectFeed(feed.data, (await call("market").catch(() => null)) ?? {}),
    );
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
      status("Kite unavailable. Sign in again to refresh holdings.");
    }
  }
  useEffect(() => {
    void refresh();
    void account();
  }, []);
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
        {["Markets", "Portfolio"].map((x) => (
          <button
            key={x}
            aria-pressed={section === x}
            onClick={() => {
              history.replaceState(
                null,
                "",
                x === "Markets" ? "#kite" : "#portfolio",
              );
              set(x);
            }}
          >
            {x}
          </button>
        ))}
        <button
          disabled={pending || state.startsWith("Loading")}
          onClick={() => {
            void refresh();
            void account();
          }}
        >
          Refresh ↻
        </button>
      </nav>
      <small role="status">{state || "Kite snapshot · " + s?.asOf}</small>
      <div hidden={section !== "Markets"}>
        <Market {...{ s, feed, pending }} />
      </div>
      <div hidden={section !== "Portfolio"}>{s && <Intelligence s={s} />}</div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Edition />);
