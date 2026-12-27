"""Fictional market laboratory. No broker imports, access tokens or order routes.
Monetary calculations use integer paise. Percent rates are in basis points.
"""

import random
from datetime import date, timedelta
from functools import lru_cache

import risk as risk_engine
import methods

VERSION = "sim-2"
FIRST = 90
LIMIT = 180
CAPITAL = 100000000
DEFAULT = risk_engine.DEFAULT
# symbol, company, industry, base price, drift, sales change %, margin %, event, countercase
NAMES = [
    (
        "LUMA",
        "Luma Transmission",
        "Power",
        483,
        30,
        18,
        15,
        "Grid expansion order signed",
        "A delayed commissioning milestone could defer revenue.",
    ),
    (
        "VALE",
        "Vale Switchworks",
        "Power",
        292,
        16,
        8,
        9,
        "New assembly line begins trials",
        "Trial output has not yet converted into commercial shipments.",
    ),
    (
        "MESA",
        "Mesa Components",
        "Industrials",
        807,
        22,
        11,
        12,
        "Export contract renewed",
        "A single customer accounts for much of the renewal.",
    ),
    (
        "ORIN",
        "Orin Machinery",
        "Industrials",
        352,
        -12,
        -6,
        4,
        "Management cuts dispatch outlook",
        "Reduced utilisation can put pressure on margins.",
    ),
    (
        "NERA",
        "Nera Health",
        "Healthcare",
        635,
        24,
        14,
        20,
        "Clinical services network expands",
        "Opening costs may absorb the first year of incremental sales.",
    ),
    (
        "TILO",
        "Tilo Diagnostics",
        "Healthcare",
        198,
        -18,
        4,
        11,
        "Regional laboratory opens",
        "New capacity may remain idle as local competition grows.",
    ),
    (
        "ARCO",
        "Arco Logistics",
        "Transport",
        421,
        9,
        7,
        6,
        "Freight volumes rise",
        "Spot fuel costs could offset the volume increase.",
    ),
    (
        "SORA",
        "Sora Transit",
        "Transport",
        145,
        -25,
        -8,
        -2,
        "Fleet renewal deferred",
        "Deferred maintenance raises operating uncertainty.",
    ),
    (
        "BASK",
        "Bask Industries ETF",
        "Industrials",
        110,
        13,
        0,
        0,
        "Index weights scheduled for review",
        "Rebalancing may increase tracking costs.",
    ),
    (
        "FENN",
        "Fenn Circuits",
        "Industrials",
        83,
        28,
        21,
        17,
        "Pilot delivery reported",
        "The order book has not been independently confirmed.",
    ),
]
DATES = []
d = date(2025, 1, 1)
while len(DATES) <= LIMIT + 6:
    if d.weekday() < 5:
        DATES.append(d.isoformat())
    d += timedelta(days=1)


def generate():
    result = {}
    for i, (symbol, name, sector, base, drift, *rest) in enumerate(NAMES):
        rng = random.Random(2000 + i)
        rows = []
        c = base * 100
        for t in range(len(DATES)):
            o = c * (10000 + rng.randint(-55, 55)) // 10000
            change = drift + rng.randint(-125, 125)
            if t % 21 in (18, 19, 20, 0, 1, 2, 3, 4, 5, 6) and i in (0, 2, 4):
                change += 34
            if t == 94 and i == 0:
                o = c * 9200 // 10000
            c = o * (10000 + change) // 10000
            v = rng.randint(80000, 230000) if i != 9 else rng.randint(120, 450)
            rows.append(
                [
                    o,
                    max(o, c) + base * rng.randint(1, 6),
                    min(o, c) - base * rng.randint(1, 6),
                    c,
                    v,
                ]
            )
        result[symbol] = rows
    return result


BARS = generate()
META = {x[0]: x for x in NAMES}


def price(s, t):
    return BARS[s][t][3]


def pct(a, b):
    return round((a - b) * 100 / b, 2)


def ret(s, t, n):
    return pct(price(s, t), price(s, t - n))


def fee(gross):
    # Fictional all-in costs including a spread allowance, rounded up per side.
    return 1000 + (gross * 18 + 9999) // 10000


def net(entry, exit, q):
    return (exit - entry) * q - fee(entry * q) - fee(exit * q)


def budget(limits):
    return {k: v * 100 for k, v in limits.items()}


@lru_cache(maxsize=512)
def scan(t):
    if not 15 <= t <= LIMIT:
        raise ValueError("Incomplete scan window")
    stocks = [s for s in BARS if s != "BASK"]
    market = round(sum(ret(s, t, 5) for s in stocks) / len(stocks), 2)
    sectors = {}
    for sector in sorted({x[2] for x in NAMES}):
        members = [s for s in stocks if META[s][2] == sector]
        sectors[sector] = round(sum(ret(s, t, 5) for s in members) / len(members), 2)
    entries = []
    for i, (s, name, sector, base, drift, sales, margin, event, against) in enumerate(
        NAMES
    ):
        p = price(s, t)
        r = ret(s, t, 5)
        excess = round(r - market, 2)
        strength = sectors[sector]
        age = (t - 88 - i % 3) % 21
        kind = "ETF" if s == "BASK" else "Equity"
        rolling = BARS[s][t - 9 : t + 1]
        liquidity = sum(b[4] for b in rolling) // 10
        volume = round(rolling[-1][4] / liquidity, 2)
        report_age = (t - 87 - i % 4) % 42
        # At the start of the fixture a report can predate its first bar.
        signals = methods.evaluate(
            BARS[s][: t + 1],
            strength,
            market,
            r,
            volume,
            age,
            report_age,
            sales,
            margin,
            kind == "ETF",
        )
        paths = [rule[1] for rule in methods.RULES if rule[0] in signals]
        issues = []
        if liquidity < 10000:
            issues.append("Thin trading volume")
        if not signals:
            issues.append("No experimental method matched")
        if (
            age > 5
            and kind != "ETF"
            and not ("volume" in signals and strength > market and excess > 0)
        ):
            issues.append(
                "Unknown catalyst needs unusual volume and sector confirmation"
            )
        if kind == "ETF" and sum(methods.WEIGHTS.get(s, {}).values()) != 100:
            issues.append("Fund overlap unverified")
        if sales < 0 and (excess <= 0 or volume < 1):
            issues.append("Weak sales without relative strength and volume support")
        stop = min(p * 975 // 1000, min(b[2] for b in rolling[-3:]))
        target = p + 2 * (p - stop)
        if stop * 100 < p * 94:
            issues.append("Invalidation over 6% away")
        verdict = "Rejected" if issues else "Candidate"
        entries.append(
            dict(
                symbol=s,
                name=name,
                sector=sector,
                kind=kind,
                p=p,
                r=r,
                day=ret(s, t, 1),
                excess=excess,
                sales=sales,
                margin=margin,
                event=event,
                against=against,
                eventDate=DATES[t - age] if age <= t else None,
                reportAge=report_age,
                signals=signals,
                sectorReturn=strength,
                age=age,
                liquidity=liquidity,
                volume=volume,
                paths=paths,
                issues=issues,
                verdict=verdict,
                stop=stop,
                target=target,
                stress=risk_engine.stress_price(stop, BARS[s], t),
                thesis=f"{name} {'leads' if excess>=0 else 'trails'} the basket by {abs(excess):.2f} percentage points over five sessions. {'No recent catalyst established.' if age>5 else 'A nearby report does not establish causality.'}",
                id=f"{VERSION}-{t}-{s}",
                asof=t,
                expires=DATES[t + 5],
            )
        )
    return (
        sorted(entries, key=lambda x: (bool(x["issues"]), -x["excess"], x["symbol"])),
        market,
        sectors,
    )


def portfolio(t, events, first=FIRST):
    cash = CAPITAL
    positions = {}
    realised = 0
    for e in events:
        if e["type"] == "Open":
            cash -= e["debit"]
            positions[e["symbol"]] = e
        elif e["type"] == "Revise":
            h = positions[e["symbol"]]
            positions[e["symbol"]] = {
                **h,
                "stop": e["stop"],
                "stress": e["stress"],
                "revised": e["t"],
            }
        elif e["type"] == "Reduce":
            cash += e["credit"]
            realised += e["pnl"]
            h = positions[e["symbol"]]
            positions[e["symbol"]] = {
                **h,
                "q": h["q"] - e["q"],
                "debit": h["debit"] - e["basis"],
                "debited": h.get("debited", 0) + max(0, -e["pnl"]),
            }
        elif e["type"] == "Close":
            cash += e["credit"]
            realised += e["pnl"]
            del positions[e["symbol"]]
    holdings = []
    for s, e in positions.items():
        mark = price(s, t)
        q = e["q"]
        gross = mark * q
        holdings.append(
            {
                **e,
                "mark": mark,
                "value": gross,
                "pnl": gross - fee(gross) - e["debit"],
                "risk": max(
                    0,
                    e["debit"] - q * e["stress"] + fee(q * e["stress"]),
                    gross - fee(gross) - q * e["stress"] + fee(q * e["stress"]),
                ),
            }
        )
    losses, curve = risk_engine.curve(t, events, BARS, DATES, CAPITAL, fee, first)
    return dict(
        losses=losses,
        cooldown=sorted(
            {
                e["symbol"]
                for e in events
                if e["type"] in ("Close", "Reduce") and e["pnl"] < 0 and t - e["t"] < 5
            }
        ),
        curve=curve,
        cash=cash,
        positions=holdings,
        realised=realised,
        deployed=sum(h["value"] for h in holdings),
        unrealised=sum(h["pnl"] for h in holdings),
        risk=sum(h["risk"] for h in holdings),
    )


def proposal(row, limits, book, mode):
    p = row["p"]
    lo, risk, binding, cluster = risk_engine.size(row, limits, book, BARS, fee, net)
    issues = list(row["issues"])
    if row["symbol"] in book["cooldown"]:
        issues.append("Five-session loss cooldown")
    if mode != "Normal":
        issues.append(
            {
                "Incomplete": "Missing required inputs",
                "Suspended": "Method suspended",
                "Stale": "Expired quote",
            }[mode]
        )
    if any(h["symbol"] == row["symbol"] for h in book["positions"]):
        issues.append("Already held")
    if lo == 0:
        issues.append("No units fit - " + ", ".join(binding))
    q = 0 if issues else lo
    return {
        **row,
        "issues": issues,
        "q": q,
        "verdict": (
            "Blocked"
            if mode != "Normal"
            else "Rejected" if issues else "Paper eligible"
        ),
        "debit": p * q + fee(p * q) if q else 0,
        "loss": -net(p, row["stop"], q) if q else 0,
        "stressLoss": -net(p, row["stress"], q) if q else 0,
        "gain": net(p, row["target"], q) if q else 0,
        "fees": fee(p * q) + fee(row["target"] * q) if q else 0,
        "headroom": max(0, risk),
        "binding": binding,
        "cluster": cluster,
        "limits": limits,
        "mode": mode,
    }


def review(t, events, limits, mode):
    rows, market, sectors = scan(t)
    book = portfolio(t, events)
    status = {e["method"]: e["type"] for e in events if "method" in e}
    paused = {k for k, v in status.items() if v != "Approve"}
    reviewed = []
    for original in rows:
        x = {**original, "issues": list(original["issues"])}
        if paused.intersection(x["signals"]):
            x["signals"] = [k for k in x["signals"] if k not in paused]
            x["paths"] = [m[1] for m in methods.RULES if m[0] in x["signals"]]
            if not x["signals"] or (
                x["age"] > 5 and x["kind"] != "ETF" and "volume" not in x["signals"]
            ):
                x["issues"].append("Required method suspended")
        reviewed.append(proposal(x, limits, book, mode))
    return reviewed, book, market, sectors


def enter(row, q, t, note):
    if type(q) != int or q < 1 or q > row["q"]:
        raise ValueError("Quantity exceeds this paper plan")
    p = row["p"]
    return dict(
        type="Open",
        symbol=row["symbol"],
        sector=row["sector"],
        q=q,
        entry=p,
        stop=row["stop"],
        target=row["target"],
        stress=row["stress"],
        debit=p * q + fee(p * q),
        originalRisk=-net(p, row["stress"], q),
        t=t,
        note=note,
        decision=row["id"],
        snapshot=row,
    )


def close(h, t, fill, reason, note=""):
    g = fill * h["q"]
    return dict(
        type="Close",
        symbol=h["symbol"],
        q=h["q"],
        entry=h["entry"],
        fill=fill,
        t=t,
        credit=g - fee(g),
        pnl=g - fee(g) - h["debit"],
        reason=reason,
        note=note,
        decision=h["decision"],
    )


def reduce_position(h, t, qty, note):
    if not note.strip() or not 0 < qty < h["q"]:
        raise ValueError("Specify a reason and fewer units than the current holding.")
    gross = h["mark"] * qty
    credit = gross - fee(gross)
    basis = h["debit"] * qty // h["q"]
    return dict(
        type="Reduce",
        symbol=h["symbol"],
        q=qty,
        basis=basis,
        entry=h["entry"],
        fill=h["mark"],
        credit=credit,
        pnl=credit - basis,
        reason="Partial paper exit",
        note=note,
        t=t,
        decision=h["decision"],
    )


def exit_check(h, t):
    o, high, low, c, v = BARS[h["symbol"]][t]
    if o <= h["stop"]:
        return close(h, t, o, "Gap below stop")
    if o >= h["target"]:
        return close(h, t, o, "Gap above target")
    if low <= h["stop"]:
        return close(
            h,
            t,
            h["stop"],
            "Both touched · stop first" if high >= h["target"] else "Stop",
        )
    if high >= h["target"]:
        return close(h, t, h["target"], "Target")
    if t - h["t"] >= 5:
        return close(h, t, c, "Time exit")


@lru_cache(maxsize=256)
def experiment(t):
    # Non-overlapping five-session forward windows. Next open entry, independent 100-unit signals.
    results = []
    for k in range(15, t - 4, 6):
        for r in scan(k)[0]:
            if r["issues"]:
                continue
            s = r["symbol"]
            buy = BARS[s][k + 1][0]
            sell = price(s, k + 5)
            q = 100
            pnl = net(buy, sell, q)
            results.append(
                dict(
                    symbol=s,
                    start=DATES[k + 1],
                    end=DATES[k + 5],
                    pnl=pnl,
                    netPct=round(100 * pnl / (buy * q + fee(buy * q)), 3),
                    sample="Earlier" if k + 5 < 65 else "Later",
                )
            )
    return results


def state(t, events, limits, mode, archives, revision):
    rows, book, market, sectors = review(t, events, limits, mode)
    for row in rows:
        row["bars"] = BARS[row["symbol"]][t - 29 : t + 1]
    basket = [
        round(
            sum(100 * price(s, i) / price(s, t - 29) for s in BARS if s != "BASK") / 9,
            3,
        )
        for i in range(t - 29, t + 1)
    ]
    for a in archives:
        if a["asof"] + 5 <= t:
            a["outcome"] = pct(price(a["symbol"], a["asof"] + 5), a["p"])
    return dict(
        t=t,
        dates=DATES[: t + 1],
        limit=LIMIT,
        mode=mode,
        rows=rows,
        book=book,
        market=market,
        sectors=sectors,
        events=events,
        limits=limits,
        archive=archives,
        revision=revision,
        basket=basket,
        experiment=experiment(t),
        methods=methods.catalog(),
    )
