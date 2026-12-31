"""Offline model evaluation. No broker client, credential handling or execution."""

from dataclasses import dataclass
from datetime import datetime, time, timedelta, date
from zoneinfo import ZoneInfo
from math import exp, isfinite
from statistics import mean, pstdev
from hashlib import sha256
import json
from availability import timing_blocks

IST = ZoneInfo("Asia/Kolkata")


@dataclass(frozen=True)
class Bar:
    day: date
    opened: float
    close: float
    volume: int
    available: datetime


def decode_fixture(packet, calendar, cutoff):
    """Parse a local Kite-shaped response. Calendar must supply close and knowledge times."""
    if (
        packet.get("mode") != "fictional"
        or packet.get("status") != "success"
        or not calendar
    ):
        raise ValueError("Fixture-only transport")
    digest = sha256(
        json.dumps(packet, sort_keys=True, allow_nan=False).encode()
    ).hexdigest()
    bars = {}
    for row in packet["data"]["candles"]:
        if len(row) not in (6, 7):
            raise ValueError("Candle shape")
        stamp = datetime.fromisoformat(row[0])
        day = stamp.date()
        if (
            stamp.utcoffset() != timedelta(hours=5, minutes=30)
            or day in bars
            or day not in calendar
        ):
            raise ValueError("Wrong session")
        close, available, received = calendar[day]
        if timing_blocks(
            observed_at=close,
            available_at=available,
            received_at=received,
            cutoff=cutoff,
        ):
            raise ValueError("Unavailable evidence")
        if close.astimezone(IST).date() != day or stamp > close:
            raise ValueError("Invalid session")
        o, h, l, c, v = row[1:6]
        if (
            not all(type(x) in (int, float) and isfinite(x) for x in (o, h, l, c))
            or not 0 < l <= min(o, c) <= max(o, c) <= h
            or type(v) != int
            or v <= 0
        ):
            raise ValueError("Invalid price or volume")
        bars[day] = Bar(day, o, c, v, received)
    if set(calendar) != set(bars):
        raise ValueError("Coverage gap")
    return digest, [bars[d] for d in sorted(bars)]


def fixture():
    from simulation import DATES, BARS

    rows = []
    sessions = {}
    for iso, bar in zip(DATES, next(iter(BARS.values())), strict=True):
        d = date.fromisoformat(iso)
        t = datetime.combine(d, time(15, 30), IST)
        sessions[d] = (t, t + timedelta(minutes=5), t + timedelta(minutes=6))
        rows.append([iso + "T00:00:00+05:30", *bar[:5]])
    return (
        dict(mode="fictional", status="success", data=dict(candles=rows)),
        sessions,
        t + timedelta(minutes=10),
    )


def capacity(*, entry, stop, gap, fees, cash, approved, remaining, group_room):
    """Paise, long-only sizing ceiling in a sandbox. Zero whenever a gate fails."""
    if (
        any(
            type(x) != int or x < 0
            for x in (entry, stop, gap, fees, cash, approved, remaining, group_room)
        )
        or not 0 < stop < entry
    ):
        return 0
    unit = entry - stop + gap + fees
    return min(
        cash // (entry + fees), group_room // entry, min(approved, remaining) // unit
    )


def features(bars, i):
    c = bars[i].close
    return (
        c / bars[i - 5].close - 1,
        c / bars[i - 15].close - 1,
        bars[i].volume / mean(r.volume for r in bars[i - 9 : i + 1]) - 1,
    )


def sigmoid(z):
    return 1 / (1 + exp(-max(-40, min(40, z))))


def fit(training):
    # Fit the scaler strictly inside each expanding fold.
    cols = list(zip(*(x for x, y in training)))
    mu = list(map(mean, cols))
    sd = [pstdev(col) or 1 for col in cols]

    def scale(x):
        return [1] + [(a - b) / c for a, b, c in zip(x, mu, sd, strict=True)]

    yx = [(y, scale(x)) for x, y in training]
    w = [0.0] * 4

    def prob(x):
        return sigmoid(sum(a * b for a, b in zip(w, x, strict=True)))

    for epoch in range(65):
        grad = [0.0] * 4
        for y, x in yx:
            err = prob(x) - y
            for k in range(4):
                grad[k] += err * x[k]
        for k in range(4):
            w[k] -= 0.15 * (grad[k] / len(yx) + (0.03 * w[k] if k else 0))
    return lambda x: prob(scale(x))


def evaluate(bars, cost_bp=20):
    """Five-session, non-overlapping windows. Signals after close, next open fills."""
    if len(bars) < 112 or not 0 <= cost_bp <= 1000:
        raise ValueError("Bad test parameters")
    for i, b in enumerate(bars):
        if (i and b.day <= bars[i - 1].day) or b.available > datetime.combine(
            b.day, time(18), IST
        ):
            raise ValueError("Not known by decision time")

    def net(i):
        return bars[i + 6].opened / bars[i + 1].opened - 1 - cost_bp / 10000

    predictions = []
    for start in range(80, len(bars) - 6, 25):
        indices = range(15, start - 6)
        training = [(features(bars, i), int(net(i) > 0)) for i in indices]
        model = fit(training)
        baseline = mean(y for _, y in training)
        for i in range(start, min(start + 25, len(bars) - 6), 5):
            p = model(features(bars, i))
            predictions.append((i, p, baseline, net(i)))
    pnl = [n if p >= 0.6 else 0.0 for i, p, b, n in predictions]
    value = peak = 1.0
    drawdown = 0.0
    for ret in pnl:
        value *= 1 + ret
        peak = max(peak, value)
        drawdown = max(drawdown, 1 - value / peak)
    return dict(
        mode="synthetic only",
        approved=False,
        cost_bp=cost_bp,
        windows=len(pnl),
        entries=sum(p >= 0.6 for i, p, b, n in predictions),
        net=value - 1,
        exit_drawdown=drawdown,
        brier=mean((p - int(n > 0)) ** 2 for i, p, b, n in predictions),
        base_brier=mean((b - int(n > 0)) ** 2 for i, p, b, n in predictions),
        observations=predictions,
    )


if __name__ == "__main__":
    digest, bars = decode_fixture(*fixture())
    for bp in (0, 20, 60):
        r = evaluate(bars, bp)
        r.pop("observations")
        print(json.dumps(dict(fixture=digest, **r)))
