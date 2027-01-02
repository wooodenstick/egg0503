// The lock coordinates one browser profile. Other devices must rely on broker limits.
let tail = Promise.resolve();
let after = 0;
export function marketRequest(
  payload:
    | { action: "universe" }
    | { action: "sweep"; symbols: string[] }
    | { action: "daily"; token: number }
    | { action: "history"; symbol: string }
    | { action: "watch-level"; symbol: string; reference?: string }
    | { action: "quotes"; symbols: string[] },
  signal?: AbortSignal,
) {
  const work = async () => {
    if (document.hidden) throw Error("Open this tab to resume.");
    if (signal?.aborted) throw Error("Stopped.");
    const delay = after - Date.now();
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    if (signal?.aborted || document.hidden) throw Error("Scan stopped.");
    const pace = 1150;
    after = Date.now() + pace;
    try {
      const r = await fetch("/api/kite", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal,
      });
      if (r.status === 429) {
        after = Date.now() + 30000;
        throw Error("Kite rate limit. Wait at least 30 seconds.");
      }
      if ([401, 403].includes(r.status))
        throw Error("Check paid access and sign in again.");
      if (r.status === 404) return null;
      if (!r.ok) throw Error("Kite is unavailable. Retry later.");
      const reply = await r.json();
      if (!reply) throw Error("Session expired. Sign in again.");
      return reply;
    } finally {
      // Keep one request per second even when a different tab holds the next lock.
      const ms = Math.min(pace, after - Date.now());
      if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
    }
  };
  const request = tail.then(() =>
    navigator.locks
      ? navigator.locks.request("golden-egg-market-read", work)
      : work(),
  );
  tail = request.then(
    () => {},
    () => {},
  );
  return request;
}
