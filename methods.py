"""Point-in-time rules for the private synthetic laboratory."""

from statistics import mean, stdev

# Key, display name, evidence family, rule, strongest competing explanation.
RULES = [
    (
        "momentum",
        "Momentum continuation",
        "Price",
        "Positive 5- and 15-session moves with at least three rising closes in five.",
        "Late buying may reverse as momentum fades.",
    ),
    (
        "breakout",
        "Range breakout",
        "Price and volume",
        "Close above the previous ten highs with volume at least its ten-session mean.",
        "The breakout may be a one-session liquidity spike.",
    ),
    (
        "pullback",
        "Trend pullback",
        "Price",
        "Positive 15-session move, below the prior five-close high and an up day.",
        "A bounce can mask the end of the trend.",
    ),
    (
        "reversion",
        "Mean reversion",
        "Price",
        "Prior close at least one standard deviation below its ten-close mean, then an up day.",
        "A persistent impairment can look oversold.",
    ),
    (
        "earnings",
        "Earnings response",
        "Results and price",
        "Mock results at most three sessions old, positive sales growth and margin, positive excess return.",
        "A recurring fixture cannot establish a genuine earnings surprise.",
    ),
    (
        "event",
        "Corporate event",
        "Event and price",
        "Event at most five sessions old, positive return and basket outperformance.",
        "The announcement may already be priced in.",
    ),
    (
        "rotation",
        "Sector rotation",
        "Sector and price",
        "Positive sector return above the basket, with the stock beating its sector.",
        "A single constituent may drive the sector.",
    ),
    (
        "relative",
        "Relative strength",
        "Price",
        "Positive five-session return ahead of both basket and sector.",
        "The same price series also drives the momentum signal.",
    ),
    (
        "etf",
        "ETF participation",
        "Fund and sector",
        "Positive fund and sector returns with tracking difference below two percentage points.",
        "Tracking costs and overlapping holdings may outweigh the move.",
    ),
    (
        "volume",
        "Unusual participation",
        "Price and volume",
        "At least 1.25 times the trailing volume mean plus a rising close.",
        "An isolated block trade can distort participation.",
    ),
]
WEIGHTS = {"BASK": {"MESA": 50, "ORIN": 30, "FENN": 20}}


def evaluate(
    bars, sector, market, five, volume, age, report_age, sales, margin, is_fund
):
    if len(bars) < 16:
        raise ValueError("Insufficient history")
    closes = [b[3] for b in bars[-16:]]
    p = closes[-1]
    up = p > closes[-2]
    positive = p > closes[0]
    rising = sum(b > a for a, b in zip(closes[-6:-1], closes[-5:]))
    prior = closes[-11:-1]
    signals = [
        positive and five > 0 and rising >= 3,
        p > max(b[1] for b in bars[-11:-1]) and volume >= 1,
        positive and p < max(closes[-6:-1]) and up,
        stdev(prior) > 0 and prior[-1] <= mean(prior) - stdev(prior) and up,
        report_age <= 3 and sales > 0 and margin > 0 and five > market,
        0 <= age <= 5 and five > 0 and five > market,
        sector > max(0, market) and five > sector,
        five > max(0, market, sector),
        five > 0 and sector > 0 and abs(five - sector) < 2,
        volume >= 1.25 and up,
    ]
    return [
        rule[0]
        for rule, on in zip(RULES, signals, strict=True)
        if on and (rule[0] == "etf") == is_fund
    ]


def catalog():
    return [
        dict(key=k, name=n, family=f, rule=r, challenge=c) for k, n, f, r, c in RULES
    ]
