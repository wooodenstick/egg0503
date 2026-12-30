"""Bounded history jobs. A review is uniquely addressable even after a correction."""

from datetime import datetime, timedelta
from urllib.parse import quote
import json
import market as m
import quality as q


def calendars(db, exchange, first, last, token):
    result = {}
    for offset in range((last - first).days + 1):
        day = first + timedelta(days=offset)
        cid, _, timings = m.request_data(db, f"v2/market/timings/{day}", token)
        hid, _, holidays = m.request_data(db, f"v2/market/holidays/{day}", token)
        state, slot = q.calendar_day(exchange, day, timings, holidays)
        if slot:
            if datetime.now(m.IST) < slot[1]:
                raise ValueError("session incomplete")
            db.execute(
                "INSERT INTO egg.session VALUES(%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING",
                (cid, exchange, day, *slot),
            )
        result[day] = (cid, hid, state, slot)
    if not any(item[3] for item in result.values()):
        raise ValueError("closed, unknown or multi-session day")
    return result


def identity_flags(db, mid, key, exchange, symbol, isin):
    flags = set()
    if not isin:
        return flags
    previous = db.execute(
        """SELECT DISTINCT l.symbol,l.isin FROM egg.listing l
         JOIN egg.receipt r ON r.id=l.receipt WHERE l.exchange=%s AND r.provider='fixture'
         AND l.receipt<>%s AND (l.isin=%s OR upper(l.symbol)=upper(%s))""",
        (exchange, mid, isin, symbol),
    ).fetchall()
    for old_symbol, old_isin in previous:
        if old_isin != isin:
            flags.add("symbol_reuse_review")
        elif old_symbol != symbol:
            flags.add("rename_review")
    if db.execute(
        """SELECT 1 FROM egg.listing WHERE receipt=%s AND provider_key<>%s
                     AND upper(symbol)=upper(%s) LIMIT 1""",
        (mid, key, symbol),
    ).fetchone():
        flags.add("ambiguous_symbol")
    if (
        exchange == "NSE"
        and db.execute(
            """SELECT 1 FROM egg.listing WHERE kind='reference_only'
            AND exchange=%s AND upper(symbol)=upper(%s) AND isin<>%s LIMIT 1""",
            (exchange, symbol, isin),
        ).fetchone()
    ):
        flags.add("reference_disagreement")
    return flags


def metadata(db, isin, first, last, token, flags, with_profile):
    aid = pid = sector = None
    if isin:
        aid, _, events = m.request_data(
            db, f"v2/fundamentals/{isin}/corporate-actions", token
        )
        if not isinstance(events, list):
            raise ValueError("invalid action list")
        for i, event in enumerate(events):
            if not event["name"] or not isinstance(event["event_details"], list):
                raise ValueError("incomplete action")
            db.execute(
                "INSERT INTO egg.actions VALUES(%s,%s,%s,%s) ON CONFLICT DO NOTHING",
                (aid, isin, i, json.dumps(event, default=str)),
            )
        flags.update(q.inspect_actions(events, first, last))
        if with_profile:
            pid, _, profile = m.request_data(
                db, f"v2/fundamentals/{isin}/profile", token
            )
            sector = profile.get("sector")
            if not isinstance(sector, str) or not sector.strip():
                flags.add("sector_unavailable")
                sector = None
        else:
            flags.add("sector_unchecked")
    return aid, pid, sector


def ingest(db, mid, keys, first, last, token, *, with_profile=False):
    if (
        not keys
        or len(keys) > 100
        or len(set(keys)) != len(keys)
        or not 0 <= (last - first).days < 31
        or last > datetime.now(m.IST).date()
    ):
        raise ValueError("invalid window or duplicate keys")
    # Read the exchange schedule once per day for the entire selection.
    schedule = None
    results = []
    for key in keys:
        match = db.execute(
            """SELECT exchange,isin,symbol FROM egg.listing l JOIN egg.receipt r ON r.id=l.receipt
                WHERE r.provider='fixture' AND receipt=%s AND provider_key=%s""",
            (mid, key),
        ).fetchone()
        if not match:
            raise ValueError("unknown listing")
        exchange, isin, symbol = match
        if schedule is None:
            schedule = calendars(db, exchange, first, last, token)
        flags = identity_flags(db, mid, key, exchange, symbol, isin)
        flags.update(
            (
                "historical_membership_unverified",
                "basis_unverified",
                "publication_time_unknown",
            )
        )
        for day, (_, _, state, _) in schedule.items():
            if state == "unknown":
                flags.add(f"calendar_unknown:{day}")
        aid, pid, sector = metadata(db, isin, first, last, token, flags, with_profile)
        bid, received, data = m.request_data(
            db,
            f"v3/historical-candle/{quote(key,safe='')}/days/1/{last}/{first}",
            token,
        )
        bars, checks = q.validate_window(
            data["candles"],
            {d: item[3] for d, item in schedule.items()},
            received,
            isin is None,
        )
        flags.update(checks)
        review = db.execute(
            """INSERT INTO egg.review(master,provider_key,first_day,last_day,prices,actions,profile,sector,flags,checks_version)
                VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s,1) RETURNING id""",
            (mid, key, first, last, bid, aid, pid, sector, sorted(flags)),
        ).fetchone()[0]
        for day, (cid, hid, state, slot) in schedule.items():
            if day in bars:
                db.execute(
                    """INSERT INTO egg.daily(receipt,master,provider_key,calendar,exchange,actions_receipt,day,o,h,l,c,volume)
                VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING""",
                    (bid, mid, key, cid, exchange, aid, day, *bars[day]),
                )
            db.execute(
                "INSERT INTO egg.review_day VALUES(%s,%s,%s,%s,%s,%s,%s)",
                (review, day, exchange, cid, hid, state, day in bars),
            )
        results.append(
            dict(
                review=review,
                key=key,
                receipt=bid,
                observed=len(bars),
                expected=sum(bool(x[3]) for x in schedule.values()),
                flags=sorted(flags),
            )
        )
    return results


def replay(db, review, cutoff):
    if cutoff.utcoffset() is None:
        raise ValueError("timezone required")
    rows = db.execute(
        """SELECT day,state,present,o,h,l,c,volume,flags FROM egg.observations
                       WHERE review=%s AND recorded<=%s ORDER BY day""",
        (review, cutoff),
    ).fetchall()
    if not rows:
        raise ValueError("review unavailable at cutoff")
    if any(
        row[1] == "unknown"
        or (row[1] != "closed" and not row[2])
        or (row[2] and row[3] is None)
        for row in rows
    ):
        raise ValueError("incomplete coverage")
    return {row[0]: row[3:8] for row in rows if row[2]}, rows[0][-1]
