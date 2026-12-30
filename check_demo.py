"""Verify the static demo using the same headers as the proposed deployment."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import json
from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="dist", **kwargs)

    def end_headers(self):
        for item in json.loads(Path("vercel.json").read_text())["headers"][0][
            "headers"
        ]:
            self.send_header(item["key"], item["value"])
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), Static
    ) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(viewport={"width": 1300, "height": 880})
        root = "http://127.0.0.1:" + str(server.server_port)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "request",
            lambda r: (
                errors.append(r.url)
                if not r.url.startswith(root + "/") or "/api/" in r.url
                else None
            ),
        )
        page.on("console", lambda m: print(m.text[:280]) if m.type == "error" else None)
        page.set_default_timeout(20000)
        requests = []
        page.on("request", lambda req: requests.append(req.url))
        page.goto(root)
        page.locator("#root:not([inert]) .brief").wait_for()
        assert not any("/sim-" in url for url in requests)
        assert not page.locator(".boot").count()
        assert page.evaluate(
            "document.fonts.ready.then(()=>document.fonts.check('500 30px \"Inter Tight\"'))"
        )

        def button(x):
            page.get_by_role("button", name=x, exact=True).click()

        try:
            page.locator(".brief button").click()
            page.locator("textarea").fill("Demo only")
            button("Accept plan")
            button("Open paper position")
            page.get_by_text("Paper position recorded.", exact=True).wait_for()
            button("Next session")
            page.get_by_text("Simulation advanced one session.", exact=True).wait_for()
            requests.clear()
            page.reload()
            page.locator("#root:not([inert]) .brief").wait_for()
            assert not any("/sim-" in url for url in requests)
            button("Journal")
            page.get_by_text("Demo only", exact=True).first.wait_for()
            button("Archive")
            page.get_by_label("Past editions").select_option(index=1)
            page.locator(".reprint").wait_for()
            button("Methodology")
            button("Run backtest")
            page.locator("table.research").wait_for(timeout=90000)
            assert not errors, errors
            print(
                "Static demo: independent mock ledger, refresh, archive and backtest passed."
            )
        except Exception:
            print(
                page.locator("body").inner_text()[:450].encode("ascii", "replace"),
                errors,
            )
            raise
        finally:
            browser.close()
            server.shutdown()
