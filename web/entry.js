// The production shell contains no user data. Every private API operation independently checks ownership.
(() => {
  const bundle = document.currentScript.dataset.app,
    box = document.querySelector("#lock"),
    root = document.querySelector("#root"),
    button = document.querySelector("#enter"),
    status = document.querySelector("#status");
  let deadline = 0,
    started = false,
    timer,
    closed = false;
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("egg-private")
      : null;
  async function call(action) {
    const r = await fetch("/api/kite", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
      cache: "no-store",
    });
    if (!r.ok) throw Error();
    return r.json();
  }
  function lock() {
    if (closed) return;
    closed = true;
    root.hidden = true;
    history.replaceState(null, "", "/#signed-out");
    location.reload();
  }
  function reveal() {
    if (closed) return;
    if (Date.now() >= deadline) {
      lock();
      return;
    }
    root.hidden = false;
    box.hidden = true;
  }
  async function check() {
    const start = Date.now();
    try {
      const data = await call("session");
      if (closed) return;
      if (!data || !Number.isFinite(data.remaining) || data.remaining <= 0) {
        if (started) {
          lock();
          return;
        }
        status.textContent =
          location.hash === "#kite-error"
            ? "Sign-in failed. Check the linked Kite account and try again."
            : "Sign in to read the markets and review your portfolio.";
        button.disabled = false;
        return;
      }
      deadline = start + data.remaining * 1000;
      clearTimeout(timer);
      timer = setTimeout(lock, Math.max(0, deadline - Date.now()));
      if (!started) {
        started = true;
        if (!location.hash || location.hash === "#signed-out")
          history.replaceState(null, "", "/#kite");
        const script = document.createElement("script");
        script.src = "/assets/" + bundle;
        script.onerror = () => {
          root.hidden = true;
          box.hidden = false;
          status.textContent = "Edition unavailable. Reload to retry.";
        };
        document.body.append(script);
      }
      if (!document.hidden) reveal();
      if (!document.hidden) window.dispatchEvent(new Event("egg-active"));
    } catch {
      root.hidden = true;
      box.hidden = false;
      status.textContent = "Cannot verify access. Reload to retry.";
    }
  }
  button.onclick = async () => {
    button.disabled = true;
    try {
      const { url } = await call("start");
      const target = new URL(url);
      if (
        target.origin !== "https://kite.zerodha.com" ||
        target.pathname !== "/connect/login"
      )
        throw Error();
      location.assign(url);
    } catch {
      status.textContent = "Kite sign-in is unavailable. Try again.";
      button.disabled = false;
    }
  };
  if (channel)
    channel.onmessage = () => {
      if (started) lock();
    };
  addEventListener("pagehide", () => {
    root.hidden = true;
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) check();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) root.hidden = true;
    else check();
  });
  addEventListener("egg-signout", lock);
  check();
})();
