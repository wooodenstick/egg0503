"""Shared simulation risk gates. Monetary amounts are integer paise except UI limits in INR."""

from datetime import date
from statistics import correlation, StatisticsError, stdev
from methods import WEIGHTS

DEFAULT = {
    "risk": 5000,
    "aggregate": 15000,
    "allocation": 150000,
    "sector": 300000,
    "deployment": 700000,
    "correlated": 250000,
    "daily": 10000,
    "weekly": 20000,
    "drawdown": 50000,
}


def curve(t, events, bars, dates, capital, fee, first):
    cash = capital
    held = {}
    high = capital
    previous = weekstart = capital
    week = None
    values = []
    for j in range(first, t + 1):
        key = date.fromisoformat(dates[j]).isocalendar()[:2]
        if key != week:
            week, weekstart = key, previous
        for e in events:
            if e["t"] != j:
                continue
            if e["type"] == "Open":
                held[e["symbol"]] = e["q"]
                cash -= e["debit"]
            elif e["type"] == "Reduce":
                held[e["symbol"]] -= e["q"]
                cash += e["credit"]
            elif e["type"] == "Close":
                del held[e["symbol"]]
                cash += e["credit"]
        equity = cash
        for s, q in held.items():
            gross = bars[s][j][3] * q
            equity += gross - fee(gross)
        high = max(equity, high)
        stats = {
            "daily": max(0, previous - equity),
            "weekly": max(0, weekstart - equity),
            "drawdown": high - equity,
        }
        previous = equity
        values.append(equity)
    return stats, values


def returns(bars, t):
    rows = bars[max(0, t - 15) : t + 1]
    if len(rows) < 16 or any(row[3] <= 0 for row in rows):
        raise ValueError("Incomplete risk history")
    return [b[3] / a[3] - 1 for a, b in zip(rows, rows[1:])]


def overlaps(symbol, other):
    return bool(
        set(WEIGHTS.get(symbol, {symbol: 100})) & set(WEIGHTS.get(other, {other: 100}))
    )


def correlated(s, other, bars, t):
    if overlaps(s, other):
        return True
    try:
        return correlation(returns(bars[s], t), returns(bars[other], t)) >= 0.70
    except StatisticsError:
        return True


def capacity(row, limits, book, bars):
    caps = {k: limits[k] * 100 for k in DEFAULT}
    s = row["symbol"]
    losses = book["losses"]
    held = book["positions"]
    cluster = [h for h in held if correlated(s, h["symbol"], bars, row["asof"])]
    capital = {
        "position": caps["allocation"],
        "cash": book["cash"],
        "deployment": caps["deployment"] - book["deployed"],
        "sector": caps["sector"]
        - sum(h["value"] for h in held if h["sector"] == row["sector"]),
        "correlated": caps["correlated"] - sum(h["value"] for h in cluster),
    }
    # Reserve available loss capacity for all existing adverse fills, including mark-to-stop giveback.
    stress = {
        "position risk": caps["risk"],
        "aggregate risk": caps["aggregate"] - book["risk"],
    }
    stress.update({k: caps[k] - losses[k] - book["risk"] for k in losses})
    if row["sales"] < 0 or row["margin"] < 0:
        stress["business risk"] = caps["risk"] // 2
    if row["age"] > 5:
        stress["unclear catalyst"] = caps["risk"] // 2
    if row["age"] <= 1:
        stress["recent event"] = caps["risk"] * 3 // 4
    return capital, stress, [h["symbol"] for h in cluster]


def size(row, limits, book, bars, fee, net):
    capital, stress, cluster = capacity(row, limits, book, bars)
    p = row["p"]
    risk = min(stress.values())
    liquid = row["liquidity"] // 100
    lo, hi = 0, min(max(0, min(capital.values()) // p), liquid)
    while lo < hi:
        q = (lo + hi + 1) // 2
        if (
            p * q + fee(p * q) <= min(capital.values())
            and -net(p, row["stress"], q) <= risk
        ):
            lo = q
        else:
            hi = q - 1
    q = lo + 1
    binding = [k for k, v in capital.items() if p * q + fee(p * q) > v]
    binding.extend(k for k, v in stress.items() if -net(p, row["stress"], q) > v)
    if q > liquid:
        binding.append("liquidity")
    return lo, max(0, risk), binding, cluster


def stress_price(stop, bars, t):
    # Greater of a 5% haircut and three trailing standard deviations.
    haircut = max(500, round(30000 * stdev(returns(bars, t))))
    return max(0, stop * (10000 - haircut) // 10000)
