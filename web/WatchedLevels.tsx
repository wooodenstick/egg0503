import React, { useEffect, useMemo, useState } from "react";
import type { Book } from "./portfolio";
import { marketRequest } from "./kiteRead";
import { watchedLevels } from "./watchSelection";
import { india } from "./discoveryMetrics";

type Level = { date: string; high: number; low: number; midpoint: number };
type Quote = { latest: Level | null; reference: Level | null };
const price = (n: number) =>
  n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });
function cutoff() {
  const now = Date.now(),
    local = new Date(now + 19800000);
  return india(
    now -
      (local.getUTCHours() * 60 + local.getUTCMinutes() < 975 ? 86400000 : 0),
  );
}
function line(level: Level) {
  return (
    <span>
      {level.date} · high ₹{price(level.high)} · low ₹{price(level.low)} ·{" "}
      <strong>midpoint ₹{price(level.midpoint)}</strong>
    </span>
  );
}

export function WatchedLevels({
  book,
  enabled,
  open,
}: {
  book?: Book;
  enabled: boolean;
  open: (page: string) => void;
}) {
  const signature = JSON.stringify(watchedLevels(book));
  const names = useMemo(
    () => JSON.parse(signature) as ReturnType<typeof watchedLevels>,
    [signature],
  );
  const [day, setDay] = useState(cutoff);
  const [attempt, retry] = useState(0);
  const [result, set] = useState<Record<string, Quote | null>>({});
  const [status, say] = useState("");
  const [loading, busy] = useState(false);
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) setDay(cutoff());
    };
    const timer = window.setInterval(tick, 60000);
    window.addEventListener("egg-active", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("egg-active", tick);
    };
  }, []);
  useEffect(() => {
    if (!enabled || !names.length) return;
    const cancel = new AbortController();
    void (async () => {
      set({});
      busy(true);
      say("");
      try {
        for (const watch of names) {
          if (!/^[A-Z0-9&-]{1,24}$/.test(watch.symbol)) {
            set((x) => ({ ...x, [watch.symbol]: null }));
            continue;
          }
          const row = (await marketRequest(
            { action: "watch-level", ...watch },
            cancel.signal,
          )) as Quote | null;
          if (!cancel.signal.aborted)
            set((x) => ({ ...x, [watch.symbol]: row }));
        }
      } catch (e) {
        if (!cancel.signal.aborted)
          say(e instanceof Error ? e.message : "Kite data unavailable.");
      } finally {
        if (!cancel.signal.aborted) busy(false);
      }
    })();
    return () => cancel.abort();
  }, [enabled, names, day, attempt]);
  return (
    <section>
      <h3>Watched stocks</h3>
      {!names.length ? (
        <p>
          Save a Watch decision or add an NSE symbol in{" "}
          <button onClick={() => open("Notebook")}>Notebook</button>.
        </p>
      ) : !enabled ? (
        <p>Paid Kite history is unavailable in this session.</p>
      ) : (
        <>
          <p>
            Kite daily candles in rupees. A saved Watch keeps its original
            reference candle, even as new sessions arrive.
          </p>
          {names.map((watch) => {
            const row = result[watch.symbol];
            return (
              <div key={watch.symbol} className="dispatch">
                <small>{watch.symbol}</small>
                <div>
                  {row?.latest ? (
                    <p>Latest available · {line(row.latest)}</p>
                  ) : (
                    <p>
                      {loading && row === undefined
                        ? "Fetching completed candle…"
                        : "No recent completed candle available."}
                    </p>
                  )}
                  {watch.reference &&
                    (row?.reference ? (
                      <p>Watch reference · {line(row.reference)}</p>
                    ) : (
                      <p>
                        Watch reference · {watch.reference} ·{" "}
                        {loading && row === undefined
                          ? "checking…"
                          : "candle unavailable"}
                      </p>
                    ))}
                </div>
              </div>
            );
          })}
          {status && <p role="status">{status}</p>}
          <button
            disabled={loading}
            onClick={() => {
              setDay(cutoff());
              retry((x) => x + 1);
            }}
          >
            Refresh watched levels ↻
          </button>
        </>
      )}
    </section>
  );
}
