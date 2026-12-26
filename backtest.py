"""Reproducible simulation with a prior-close signal and next-open execution."""

from functools import lru_cache
from statistics import mean, stdev
import math
import simulation as sim
from methods import RULES

KEYS = [r[0] for r in RULES]


def mark_fill(p, bps, buy):
    return (p * (10000 + (bps if buy else -bps)) + (9999 if buy else 0)) // 10000


def metrics(events, curve, first, last, missed):
    exits = [e for e in events if e["type"] == "Close"]
    pnl = [e["pnl"] for e in exits]
    positive = sum(max(0, n) for n in pnl)
    losses = sum(max(0, -n) for n in pnl)
    peak = sim.CAPITAL
    draw = 0
    for v in curve:
        peak = max(peak, v)
        draw = max(draw, 100 * (peak - v) / peak)
    daily = [v / u - 1 for u, v in zip([sim.CAPITAL] + curve, curve)]
    benchmark = (
        mean(
            [
                sim.price(s, last) / sim.BARS[s][first][0] - 1
                for s in sim.BARS
                if s != "BASK"
            ]
        )
        * 100
    )
    result = sim.pct(curve[-1], sim.CAPITAL)
    costs = sum(
        sim.fee(e["q"] * (e["fill"] if e["type"] == "Close" else e["entry"]))
        for e in events
    )
    return dict(
        trades=len(exits),
        gross=sum(pnl) + costs,
        costs=costs,
        net=sum(pnl),
        returnPct=result,
        benchmark=round(benchmark, 2),
        excess=round(result - benchmark, 2),
        drawdown=round(draw, 2),
        win=round(100 * sum(v > 0 for v in pnl) / len(pnl), 1) if pnl else None,
        expectancy=round(mean(pnl)) if pnl else None,
        profitFactor=round(positive / losses, 2) if losses else None,
        sharpe=(
            round(mean(daily) * math.sqrt(252) / stdev(daily), 2)
            if len(daily) > 1 and stdev(daily)
            else None
        ),
        missed=missed,
    )


def simulate(key, first, last, limits, slip=0):
    if (
        key not in KEYS + ["union", "cash"]
        or not 16 <= first <= last <= sim.LIMIT
        or not 0 <= slip <= 100
    ):
        raise ValueError("Invalid experiment")
    events = []
    missed = 0
    trades = []
    for i in range(first, last + 1):
        # No entry whose five-bar exit could fall outside this partition.
        if i + 4 <= last:
            book = sim.portfolio(i - 1, events, first - 1)
            for row in sim.scan(i - 1)[0]:
                if row["issues"] or (key != "union" and key not in row["signals"]):
                    continue
                s = row["symbol"]
                prior = sim.proposal(row, limits, book, "Normal")
                if not prior["q"]:
                    continue
                price = mark_fill(sim.BARS[s][i][0], slip, True)
                if not row["stop"] < sim.BARS[s][i][0] <= price < row["target"]:
                    missed += 1
                    continue
                candidate = sim.proposal(
                    {
                        **row,
                        "p": price,
                        "stress": mark_fill(row["stress"], slip, False),
                    },
                    limits,
                    book,
                    "Normal",
                )
                q = min(candidate["q"], prior["q"])
                if not q:
                    missed += 1
                    continue
                entry = sim.enter(candidate, q, i, "")
                # Reserve cash immediately, before the next simultaneous order.
                entry["start"] = i
                events.append(entry)
                amount = price * q
                reserved = -sim.net(price, entry["stress"], q)
                book["cash"] -= entry["debit"]
                book["deployed"] += amount
                book["risk"] += reserved
                book["positions"].append({**entry, "risk": reserved, "value": amount})
        for h in sim.portfolio(i, events, first)["positions"]:
            out = sim.exit_check(h, i)
            if not out and i == h["start"] + 4:
                out = sim.close(h, i, sim.price(h["symbol"], i), "Five-session exit")
            if out:
                fill = mark_fill(out["fill"], slip, False)
                out = sim.close(h, i, fill, out["reason"])
                events.append(out)
                trades.append(
                    dict(
                        symbol=h["symbol"],
                        start=sim.DATES[h["start"]],
                        end=sim.DATES[i],
                        reason=out["reason"],
                        q=h["q"],
                        entry=h["entry"],
                        exit=fill,
                        pnl=out["pnl"],
                    )
                )
    book = sim.portfolio(last, events, first)
    if book["positions"] or sum(r["pnl"] for r in trades) != book["cash"] - sim.CAPITAL:
        raise ArithmeticError("Ledger mismatch")
    return dict(
        **metrics(events, book["curve"], first, last, missed),
        fills=trades,
        curve=book["curve"],
        start=sim.DATES[first],
        end=sim.DATES[last],
        method=key
    )


def brief(trial):
    return {k: v for k, v in trial.items() if k not in ("fills", "curve")}


@lru_cache(maxsize=12)
def run(t, packed, slip):
    if not sim.FIRST <= t <= sim.LIMIT:
        raise ValueError("Invalid cutoff")
    limits = dict(packed)
    # Fixed boundaries. Every segment starts flat. No outcome spans two segments.
    tests = []
    for key in KEYS + ["union"]:
        training = simulate(key, 16, 44, limits, slip)
        validation = simulate(key, 45, 64, limits, slip)
        heldout = simulate(key, 65, t, limits, slip)
        tests.append(
            dict(training=brief(training), validation=brief(validation), test=heldout)
        )
    folds = []
    for start in range(65, t - 3, 20):
        end = min(start + 19, t)
        prior = [simulate(k, 16, start - 1, limits, slip) for k in KEYS]
        top = max(prior, key=lambda x: x["net"])
        key = top["method"] if top["net"] > 0 else "cash"
        folds.append(
            dict(
                selectedThrough=sim.DATES[start - 1],
                **brief(simulate(key, start, end, limits, slip))
            )
        )
    return dict(
        trials=tests,
        folds=folds,
        slip=slip,
        limits=limits,
        version=sim.VERSION,
        asof=sim.DATES[t],
    )
