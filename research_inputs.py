"""Optional research observations. They cannot enter the simulated portfolio."""

from datetime import datetime, timezone
from decimal import Decimal
import json
from urllib.parse import urlencode, urlsplit
from urllib.error import HTTPError
from psycopg.types.json import Jsonb
import market


def income(data):
    if (data["type"], data["time_period"], data["units_in"]) != (
        "consolidated",
        "quarterly",
        "crore",
    ):
        raise ValueError("unexpected reporting scope")
    history = {}
    for category in data["income_statement"]:
        name = category["category"]
        if name not in ("revenue", "operating_profit", "net_profit"):
            continue
        if name in history:
            raise ValueError("duplicate line item")
        history[name] = {}
        for row in category["history"]:
            period, value = row["period"], row["value"]
            if not period or period in history[name]:
                raise ValueError("ambiguous period")
            if value is not None and (
                type(value) not in (Decimal, int) or not Decimal(value).is_finite()
            ):
                raise ValueError("invalid amount")
            history[name][period] = None if value is None else str(value)
    periods = list(history.get("revenue", {}))
    if not periods:
        raise ValueError("no revenue periods")
    return [
        dict(
            period=p,
            revenue=history["revenue"][p],
            operating=history.get("operating_profit", {}).get(p),
            profit=history.get("net_profit", {}).get(p),
        )
        for p in periods[:4]
    ]


def news_summary(body, key, when):
    # Retain counts and times only. No linked page fetches or article storage.
    if body["status"] != "success":
        raise ValueError("news unavailable")
    data = body["data"]
    if isinstance(data, list):
        if len(data) != 1:
            raise ValueError("ambiguous grouping")
        data = data[0]
    if set(data) != {key} or not isinstance(data[key], list):
        raise ValueError("key mismatch")
    stamps = {}
    for row in data[key]:
        url = row["article_link"]
        instant = datetime.fromtimestamp(row["published_time"] / 1000, timezone.utc)
        if (
            instant > when
            or urlsplit(url).scheme != "https"
            or not urlsplit(url).hostname
        ):
            raise ValueError("invalid news reference")
        stamps[url] = instant
    page = body.get("metadata", {}).get("page", {})
    return dict(
        count=len(stamps),
        latest=max(stamps.values()).isoformat() if stamps else None,
        more=page.get("total_pages") != 1,
    )


def capture(db, review, token):
    rid, key = review["review"], review["key"]
    match = db.execute(
        """SELECT l.isin FROM egg.review r JOIN egg.listing l
       ON r.master=l.receipt AND r.provider_key=l.provider_key WHERE r.id=%s AND r.provider_key=%s""",
        (rid, key),
    ).fetchone()
    if not match:
        raise ValueError("unknown review")
    isin = match[0]
    if not isin:
        return
    for kind in ("income", "news"):
        info = {}
        receipt = None
        try:
            with db.transaction():
                if kind == "income":
                    path = f"v2/fundamentals/{isin}/income-statement?type=consolidated&time_period=quarterly"
                    receipt, when, data = market.request_data(db, path, token)
                    info = {"facts": income(data), "received": when.isoformat()}
                else:
                    path = "v2/news?" + urlencode(
                        dict(
                            category="instrument_keys",
                            instrument_keys=key,
                            page_number=1,
                            page_size=100,
                        )
                    )
                    raw, when = market.fetch(market.API + path, token)
                    info = {
                        **news_summary(json.loads(raw), key, when),
                        "received": when.isoformat(),
                    }
        except HTTPError as exc:
            if exc.code in (401, 403, 429):
                raise
            info = {"error": f"HTTP {exc.code}"}
            receipt = None
        except (
            KeyError,
            TypeError,
            ValueError,
            AttributeError,
            OverflowError,
            OSError,
        ):
            info = {"error": "Missing, unreachable or incompatible response"}
            receipt = None
        db.execute(
            "INSERT INTO egg.supplement(review,kind,receipt,details) VALUES(%s,%s,%s,%s)",
            (rid, kind, receipt, Jsonb(info)),
        )
        review[kind] = "unavailable" if "error" in info else "staged"
