"""Conservative checks for dated evidence. No inferred exchange sessions."""

from datetime import date, datetime
from decimal import Decimal
from fractions import Fraction
import re
from market import IST, session, daily


def calendar_day(exchange, day, timings, holidays):
    if not isinstance(timings, list) or not isinstance(holidays, list):
        raise ValueError("invalid calendar response")
    slots = [session(x, day) for x in timings if x["exchange"] == exchange]
    special = []
    closed = False
    for item in holidays:
        if item["date"] != day.isoformat():
            raise ValueError("wrong holiday date")
        if item["holiday_type"] != "TRADING_HOLIDAY":
            continue
        if exchange in item["closed_exchanges"]:
            closed = True
        special.extend(
            session(x, day) for x in item["open_exchanges"] if x["exchange"] == exchange
        )
    if closed and (slots or special) or special and special != slots:
        raise ValueError("conflicting calendar")
    if closed:
        return "closed", None
    if not slots:
        # An empty provider response cannot establish an exchange holiday.
        return "unknown", None
    if len(slots) != 1:
        raise ValueError("multiple sessions")
    return ("special" if special else "open"), slots[0]


def inspect_actions(events, first, last):
    issues = set()
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    for event in events:
        try:
            d, m, y = event["expiry_date"].split()
            ex = date(int(y), months.index(m.title()) + 1, int(d))
        except (ValueError, KeyError, AttributeError):
            issues.add("action_date_unknown")
            continue
        if not first <= ex <= last:
            continue
        issues.add("corporate_action_review")
        kind = event["name"].lower()
        if kind in ("split", "bonus"):
            if not re.fullmatch(r"[1-9][0-9]*:[1-9][0-9]*", event.get("ratio") or ""):
                issues.add("action_ratio_unknown")
        elif kind == "dividend":
            if type(event.get("amount")) not in (int, Decimal) or event["amount"] <= 0:
                issues.add("dividend_amount_unknown")
        else:
            issues.add("unsupported_action")
    return issues


def adjust_share_count(bars, ex_day, *, old_shares, new_shares, basis):
    """Explicit reviewed share conversion only. Exact fractions, never mutates raw bars."""
    if basis != "verified_unadjusted" or any(
        type(x) != int or x <= 0 for x in (old_shares, new_shares)
    ):
        raise ValueError("unverified conversion")
    factor = Fraction(old_shares, new_shares)
    return {
        day: (
            tuple(Fraction(p) * factor for p in row[:4]) + (Fraction(row[4]) / factor,)
            if day < ex_day
            else row
        )
        for day, row in bars.items()
    }


def validate_window(candles, calendar, received, is_index):
    if not isinstance(candles, list):
        raise ValueError("invalid candles")
    bars = {}
    issues = set()
    for candle in candles:
        stamp = datetime.fromisoformat(candle[0])
        if stamp.utcoffset() is None:
            raise ValueError("naive candle")
        day = stamp.astimezone(IST).date()
        if day not in calendar or calendar[day] is None:
            raise ValueError("unexpected candle")
        if day in bars:
            raise ValueError("duplicate candle")
        end = calendar[day][1]
        if stamp > end:
            raise ValueError("timestamp after close")
        bars[day] = daily([candle], day, end, received)
    previous = None
    for day, slot in sorted(calendar.items()):
        if not slot:
            continue
        if day not in bars:
            issues.add(f"missing:{day}")
            previous = None
            continue
        o, h, l, c, v = bars[day]
        if not is_index and not v:
            issues.add(f"no_volume:{day}")
        # A gap between daily ranges warrants review, even if the prices are genuine.
        if previous and (l > previous[1] or h < previous[2]):
            issues.add(f"disjoint_ranges:{day}")
        previous = bars[day]
    return bars, issues


def compare_series(primary, other):
    """Inputs must refer to the same venue, instrument, basis and units."""
    differences = {}
    for day in primary.keys() | other.keys():
        if day not in primary or day not in other:
            differences[day] = ["coverage"]
        else:
            fields = ("open", "high", "low", "close", "volume")
            changed = [
                name
                for name, x, y in zip(fields, primary[day], other[day], strict=True)
                if x != y
            ]
            if changed:
                differences[day] = changed
    return differences
