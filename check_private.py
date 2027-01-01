"""Exercise the private edition against a fully intercepted synthetic session."""

from playwright.sync_api import sync_playwright
from pathlib import Path
import base64
import re
import json


def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)
        for width in (390, 1280):
            page = browser.new_page(viewport=dict(width=width, height=850))
            page.set_default_timeout(16000)
            authenticated = False
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))

            def stub(route):
                nonlocal authenticated
                assert route.request.url.startswith("https://egg0503.vercel.app/")
                url = route.request.url.split("vercel.app/")[-1].split("#")[0]
                if url == "api/kite":
                    if route.request.post_data_json["action"] == "session":
                        return route.fulfill(
                            json={"remaining": 1200} if authenticated else {},
                            status=200,
                        )
                    assert authenticated
                    if route.request.post_data_json == {"action": "clear"}:
                        authenticated = False
                        return route.fulfill(
                            body="null", content_type="application/json"
                        )
                    if route.request.post_data_json == {"action": "market"}:
                        return route.fulfill(json={})
                    assert route.request.post_data_json == {"action": "view"}
                    return route.fulfill(
                        json=dict(
                            asOf="test",
                            remaining=1200,
                            journalKey=base64.b64encode(bytes(32)).decode(),
                            balance=5000,
                            rawCash=4500,
                            holdings=[
                                dict(
                                    symbol="SAMPLE",
                                    venue="NSE",
                                    product="CNC",
                                    quantity=20,
                                    average=50,
                                    last=55,
                                    pnl=100,
                                    pending=0,
                                    pledged=0,
                                )
                            ],
                            positions=[],
                        )
                    )
                return route.fulfill(path=str(Path("live-dist") / (url or "index.html")))

            page.route("**/*", stub)

            def visit():
                page.goto("https://egg0503.vercel.app/#kite")
                for i in range(6):
                    page.locator(".chapters button").nth(i).click()
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width, i)
                page.get_by_role("button", name="Portfolio", exact=True).click()
                page.locator(".pf-index").wait_for()

            if Path("live-dist/assets/entry.js").exists() and "entry.js" in Path(
                "dist/index.html"
            ).read_text(encoding="utf-8"):
                page.goto("https://egg0503.vercel.app/")
                page.locator("#enter:enabled").wait_for()
                assert page.locator(".pf-index").count() == 0
                assert page.locator("#root").inner_text() == ""
                print(
                    "WebGPU available:",
                    page.evaluate(
                        "async()=>!!(navigator.gpu && await navigator.gpu.requestAdapter())"
                    ),
                )
            authenticated = True
            page.goto("about:blank")
            visit()

            def section(i):
                page.locator(".pf-index button").nth(i).click()
                assert page.evaluate(
                    "document.documentElement.scrollWidth<=innerWidth"
                ), (width, i)

            page.get_by_text("Write a thesis", exact=False).wait_for()
            section(1)
            page.locator(".pf input").press("Home")
            section(2)
            for item, num in zip(
                page.locator(".pf input").all(),
                ("100", "2000", "5", "10", "30", "1"),
                strict=True,
            ):
                item.fill(num)
            page.get_by_text("Your assumptions clear", exact=False).wait_for()
            section(3)
            for field in page.locator(".pf textarea").all():
                field.fill("Synthetic rationale")
            page.locator("[name=floor]").fill("52")
            page.locator("[name=budget]").fill("70")
            page.locator("[name=due]").fill("2035-01-01")
            page.get_by_text("Record decision", exact=True).click()
            page.get_by_text("Save revised thesis").wait_for()
            assert page.locator("[name=budget]").get_attribute("max") == "70"
            page.locator("[name=revision]").fill("Earnings updated")
            page.get_by_text("Save revised thesis").click()
            page.locator("[name=revision]").filter(visible=True).wait_for()
            section(4)
            page.get_by_text("Independent verdict", exact=False).wait_for()
            section(5)
            assert page.locator(".pf select").first.locator("option").count() == 2
            for field in page.locator(".pf textarea").all():
                field.fill("Hypothesis under test")
            page.get_by_text("Append review").click()
            page.get_by_text("Review recorded.", exact=False).wait_for()
            assert not page.evaluate(
                "JSON.stringify(localStorage).includes('Synthetic rationale')"
            )
            page.reload()
            page.get_by_text("decisions awaiting evaluation", exact=False).wait_for()
            section(5)
            assert page.locator(".pf details").count() == 1
            section(6)
            page.get_by_text("Add a dated research note").click()
            for k, v in {
                "symbol": "BSE",
                "source": "Sample filing",
                "published": "2025-01-01",
                "finding": "Synthetic evidence only",
            }.items():
                page.locator(f".ask [name={k}]").fill(v)
            page.get_by_text("Save research note").click()
            page.get_by_text("Research note saved on this browser.").wait_for()
            page.locator(".ask textarea").first.fill(
                "Should I buy BSE today? It is below its all-time high"
            )
            page.locator(".ask .dark").first.click()
            page.locator(".ask-entry").first.wait_for()
            assert (
                "No trade recommendation"
                in page.locator(".ask-entry").first.inner_text()
            )
            assert (
                "Synthetic evidence only"
                in page.locator(".ask-entry").first.inner_text()
            )
            page.get_by_text("New conversation +").click()
            page.locator(".ask textarea").first.fill("Remember BSE? What changed?")
            page.locator(".ask .dark").first.click()
            page.locator(".ask-entry").first.wait_for()
            assert "Earlier question" in page.locator(".ask-entry").first.inner_text()
            assert not page.evaluate(
                "JSON.stringify(localStorage).includes('Remember BSE')"
            )
            page.reload()
            page.get_by_text("decisions awaiting evaluation", exact=False).wait_for()
            section(6)
            page.locator(".ask-entry").first.wait_for()
            assert page.locator(".ask select option").count() == 2
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if "entry.js" in Path("live-dist/index.html").read_text(encoding="utf-8"):
                page.get_by_role(
                    "button", name="Sign out of Golden Egg", exact=True
                ).click()
                page.locator("#enter:enabled").wait_for()
                assert not authenticated and page.locator(".ask-entry").count() == 0
            assert not errors, errors
            print(width, "seven sections and encrypted history passed")
            page.close()
        browser.close()


if __name__ == "__main__":
    run()
