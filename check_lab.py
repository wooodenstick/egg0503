"""End-to-end smoke test using a separate temporary PostgreSQL cluster."""

import os
import sys
from pathlib import Path


def browser():
    from playwright.sync_api import sync_playwright

    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="msedge", headless=True)
        page = b.new_page(viewport={"width": 1300, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(7000)
        page.goto("http://127.0.0.1:18473")

        def button(name):
            page.get_by_role("button", name=name, exact=True).click()

        def visible(txt):
            page.get_by_text(txt, exact=True).first.wait_for()

        def nav(i):
            page.locator("nav button").nth(i).click()

        visible("Daily briefing")
        page.evaluate("document.fonts.ready")
        if os.getenv("EGG_PREVIEW") == "1":
            page.screenshot(path="preview.png")
        assert page.evaluate("document.fonts.check('500 30px Inter Tight')")
        for width in [1360, 768, 360]:
            page.set_viewport_size({"width": width, "height": 860})
            for edition in ["Morning", "Midday", "Weekend", "Closing"]:
                button(edition)
                assert page.evaluate(
                    "document.documentElement.scrollWidth<=innerWidth"
                ), (edition, width)
                if edition != "Closing":
                    assert page.locator(".tape>div").count() == 9
        page.set_viewport_size({"width": 1300, "height": 900})
        page.locator(".byline .bookmark").click()
        button("Type Aa")
        page.get_by_label("More line spacing").check()
        page.get_by_label("Text size").select_option("1.15")
        page.reload()
        visible("Daily briefing")
        page.locator(".publication.spaced").wait_for()
        button("Type Aa")
        button("Reset")
        button("Reading list (1)")
        page.locator(".savedrow button").first.click()
        button("Close story ×")
        button("Remove")
        button("Dismiss ×")
        button("Contents")
        page.locator(".index button").nth(2).click()
        page.locator(".brief button").click()
        page.locator(".drawer .bookmark").click()
        button("Close")
        button("Reading list (1)")
        page.locator(".savedrow button").first.click()
        visible("Original record")
        assert not page.locator(".drawer textarea").count()
        button("Close")
        button("Remove")
        button("Dismiss ×")
        page.locator(".brief button").click()
        page.set_viewport_size({"width": 360, "height": 800})
        assert page.locator(".overlay").evaluate("e=>e.scrollWidth<=e.clientWidth")
        button("Focus")
        button("Full view")
        page.set_viewport_size({"width": 1300, "height": 900})
        page.locator(".marginal").first.click()
        page.get_by_label("Personal annotation").fill("Check peer group")
        button("Save highlight")
        page.locator("mark").first.wait_for()
        page.keyboard.press("Alt+ArrowDown")
        page.locator(".turn button").first.click()
        page.locator("mark").first.wait_for()
        for action, confirmation in [
            ("Defer", "Deferred for review in Journal."),
            ("Reject", "Rejection recorded."),
            ("Investigate further", "Research question added to Journal."),
        ]:
            page.locator("textarea").fill("Independent test")
            button(action)
            visible(confirmation)
            page.locator(".brief button").click()
        if os.getenv("EGG_TEST_AI") == "1":
            button("Prioritise an objection")
            page.get_by_text("selected for review", exact=False).first.wait_for(
                timeout=55000
            )
        page.locator("textarea").fill("recheck after the report")
        button("Accept plan")
        visible("Plan accepted. No paper position opened.")
        button("Open paper position")
        visible("Paper position recorded.")
        page.reload()
        nav(5)
        visible("Close paper position")
        page.get_by_text("Reduce this position", exact=True).click()
        page.locator('[name="units"]').fill("1")
        page.locator('[name="reason"]').fill("Reduce simulated sector exposure")
        button("Record reduction")
        visible("Partial paper exit recorded.")
        page.on("dialog", lambda d: d.accept())
        button("Close paper position")
        visible("Paper exit recorded.")
        nav(6)
        visible("recheck after the report")
        page.get_by_text("Trade retrospectives", exact=True).click()
        page.get_by_text("The editor’s weekly letter", exact=True).click()
        page.get_by_text("Monthly performance review", exact=True).click()
        nav(7)
        page.get_by_label("Past editions").select_option(index=1)
        page.locator(".reprint").wait_for()
        page.locator(".archive").first.click()
        visible("Original record")
        page.keyboard.press("Escape")
        nav(8)
        page.get_by_label("Additional slippage").select_option("25")
        button("Run backtest")
        page.locator("table.research").wait_for(timeout=45000)
        assert page.locator("table.research tbody tr").count() == 11
        page.locator("table.research tbody tr").first.click()
        visible("Walk-forward review")
        nav(0)
        nav(8)
        page.get_by_label("Saved experiments").select_option(index=1)
        visible("Walk-forward review")
        page.set_viewport_size({"width": 360, "height": 830})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.set_viewport_size({"width": 1300, "height": 900})
        nav(9)
        page.locator("select").select_option("Stale")
        button("Save paper limits")
        visible("Simulation settings updated.")
        nav(0)
        visible("Research incomplete")
        assert page.get_by_role("button", name="Next session").is_disabled()
        nav(9)
        page.locator("select").select_option("Normal")
        button("Save paper limits")
        visible("Simulation settings updated.")
        button("Next session")
        visible("Simulation advanced one session.")
        for width in [1440, 768, 360]:
            page.set_viewport_size({"width": width, "height": 830})
            for i in range(10):
                if width < 901:
                    button("Navigation")
                nav(i)
                assert page.evaluate(
                    "document.documentElement.scrollWidth<=innerWidth"
                ), (width, i)
        assert not errors, errors
        b.close()
        print(
            "Paper lifecycle, refresh, archive, stale gate and 30 layout checks passed"
        )


if __name__ == "__main__":
    if "--browser" in sys.argv:
        browser()
    else:
        import tempfile, threading, subprocess, time
        from unittest.mock import patch

        os.environ["GOLDEN_EGG_PORT"] = "18473"
        os.environ.pop("EGG_OPEN", None)
        import app

        def check(application, **kw):
            server = app.uvicorn.Server(app.uvicorn.Config(application, **kw))
            thread = threading.Thread(target=server.run, daemon=True)
            thread.start()
            try:
                for _ in range(100):
                    if server.started:
                        break
                    time.sleep(0.1)
                assert server.started
                subprocess.run(["python", "-B", __file__, "--browser"], check=True)
            finally:
                server.should_exit = True
                thread.join(timeout=10)

        with tempfile.TemporaryDirectory(dir=Path.home()) as tmp, patch.object(
            app.uvicorn, "run", check
        ):
            app.runner.cluster(Path(tmp), None, maintenance=app.serve)
