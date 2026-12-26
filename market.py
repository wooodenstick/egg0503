"""Single-user read-only pilot. No broker orders or portfolio access."""

import gzip
import hashlib
import json
import re
import time
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, build_opener, HTTPRedirectHandler
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")
QUERY = """SELECT DISTINCT ?company ?exchange ?isin ?ticker WHERE {
 VALUES ?exchange { wd:Q638740 wd:Q638398 }
 ?company p:P414 ?listing ; wdt:P946 ?isin .
 ?listing ps:P414 ?exchange ; pq:P249 ?ticker .
 FILTER NOT EXISTS { ?listing pq:P582 ?end }
} LIMIT 5000"""
WIKI = "https://query.wikidata.org/sparql?" + urlencode(
    {"format": "json", "query": QUERY}
)
API = "https://api.upstox.com/"
ASSETS = "https://assets.upstox.com/market-quote/instruments/exchange/"
LIMIT = 96 * 1024 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url, token=None):
    headers = {
        "User-Agent": "GoldenEggPersonalResearch/0.1 (private single-user; Wikidata identity QA)"
    }
    if token:
        if not url.startswith(API):
            raise ValueError("unsafe token destination")
        headers["Authorization"] = "Bearer " + token
        time.sleep(1)
    with build_opener(NoRedirect()).open(
        Request(url, headers=headers), timeout=35
    ) as r:
        raw = r.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise ValueError("oversize payload")
    return raw, datetime.now(timezone.utc)


def valid_isin(code):
    if not isinstance(code, str) or not re.fullmatch(r"IN[A-Z0-9]{9}[0-9]", code):
        return False
    digits = "".join(str(int(ch, 36)) for ch in code)
    return (
        sum(sum(divmod(int(d) * (1 + i % 2), 10)) for i, d in enumerate(digits[::-1]))
        % 10
        == 0
    )


def listing(row, exchange):
    key, symbol = row["instrument_key"], row["trading_symbol"]
    kind = row["segment"]
    isin = row.get("isin") or None
    if (
        row["exchange"] != exchange
        or not key.startswith(kind + "|")
        or not symbol.strip()
    ):
        raise ValueError("identity")
    if kind == exchange + "_EQ":
        if not valid_isin(isin) or key != kind + "|" + isin:
            raise ValueError("isin")
    elif kind != exchange + "_INDEX":
        raise ValueError("segment")
    if kind.endswith("_INDEX"):
        isin = None
    if (
        not key.split("|", 1)[1].strip()
        or not isinstance(row["instrument_type"], str)
        or not row["instrument_type"].strip()
    ):
        raise ValueError("missing identity fields")
    return key, exchange, isin, symbol, row["instrument_type"], json.dumps(row)


def wiki_row(row):
    company, exchange, isin, symbol = [
        row[k]["value"] for k in ("company", "exchange", "isin", "ticker")
    ]
    venue = {"Q638740": "NSE", "Q638398": "BSE"}[exchange.split("/")[-1]]
    if not valid_isin(isin) or not symbol.strip():
        raise ValueError("identity")
    return (
        "|".join((company, venue, isin, symbol)),
        venue,
        isin,
        symbol,
        "reference_only",
        json.dumps(row),
    )


def session(row, day):
    start, end = [
        datetime.fromtimestamp(row[k] / 1000, IST) for k in ("start_time", "end_time")
    ]
    if start.date() != day or end.date() != day or end <= start:
        raise ValueError("invalid session")
    return start, end


def daily(candles, day, close, received):
    if len(candles) != 1:
        raise ValueError("missing or duplicate candle")
    stamp, o, h, l, c, v, *rest = candles[0]
    start = datetime.fromisoformat(stamp)
    if (
        start.utcoffset() is None
        or start.astimezone(IST).date() != day
        or close.date() != day
        or received < close
    ):
        raise ValueError("wrong day or incomplete")
    if any(
        type(x) not in (int, Decimal) or not Decimal(x).is_finite()
        for x in (o, h, l, c)
    ):
        raise ValueError("invalid price")
    if not (0 < l <= min(o, c) <= max(o, c) <= h) or type(v) != int or v < 0:
        raise ValueError("invalid OHLCV")
    return o, h, l, c, v


def schema(db):
    db.execute(Path(__file__).with_name("phase1.sql").read_text())


def receipt(db, provider, scope, raw, when):
    digest = hashlib.sha256(raw).hexdigest()
    args = provider, scope, digest
    db.execute(
        "INSERT INTO egg.receipt(provider,scope,digest,received,payload) VALUES(%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING",
        (*args, when, raw),
    )
    return db.execute(
        "SELECT id,received FROM egg.receipt WHERE provider=%s AND scope=%s AND digest=%s",
        args,
    ).fetchone()


def master(db, exchange=None):
    if exchange not in (None, "NSE", "BSE"):
        raise ValueError("unknown exchange")
    url = ASSETS + exchange + ".json.gz" if exchange else WIKI
    raw, when = fetch(url)
    if exchange:
        import io

        with gzip.GzipFile(fileobj=io.BytesIO(raw)) as stream:
            body = stream.read(LIMIT + 1)
        if len(body) > LIMIT:
            raise ValueError("oversize master")
        rows = json.loads(body)
    else:
        rows = json.loads(raw)["results"]["bindings"]
    rid, _ = receipt(db, "upstox" if exchange else "wikidata", url, raw, when)
    accepted, issues = {}, []
    for i, row in enumerate(rows):
        if exchange and row.get("segment") not in (
            exchange + "_EQ",
            exchange + "_INDEX",
        ):
            continue
        try:
            item = listing(row, exchange) if exchange else wiki_row(row)
        except (KeyError, TypeError, ValueError, AttributeError):
            issues.append((rid, i, "invalid_identity"))
            continue
        if item[0] in accepted:
            issues.append((rid, i, "duplicate_key"))
            accepted[item[0]] = None
        else:
            accepted[item[0]] = item
    good = [(rid, *item) for item in accepted.values() if item]
    if not good:
        raise ValueError("no valid listings")
    with db.cursor() as cur:
        cur.executemany(
            "INSERT INTO egg.listing VALUES(%s,%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING",
            good,
        )
        cur.executemany(
            "INSERT INTO egg.issue VALUES(%s,%s,%s) ON CONFLICT DO NOTHING", issues
        )
    return rid, len(good), len(issues)


def request_data(db, path, token):
    if not token:
        raise ValueError("missing token")
    raw, when = fetch(API + path, token)
    body = json.loads(raw, parse_float=Decimal)
    if body["status"] != "success":
        raise ValueError("provider failure")
    rid, first = receipt(db, "upstox", path, raw, when)
    return rid, first, body["data"]


def aggregate(bars, expected_days, frequency):
    """Caller must supply a complete, independently verified session calendar."""
    if frequency not in ("week", "month") or not expected_days:
        raise ValueError("missing calendar or unsupported frequency")
    dates = sorted(expected_days)
    if len(set(dates)) != len(dates) or sorted(bars) != dates:
        raise ValueError("coverage mismatch")
    periods = {
        d.isocalendar()[:2] if frequency == "week" else (d.year, d.month) for d in dates
    }
    if len(periods) != 1:
        raise ValueError("mixed periods")
    values = [bars[d] for d in dates]
    return (
        values[0][0],
        max(v[1] for v in values),
        min(v[2] for v in values),
        values[-1][3],
        sum(v[4] for v in values),
    )
