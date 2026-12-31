from unittest import TestCase
from dataclasses import replace
from datetime import timedelta
from offline_lab import fixture, decode_fixture, evaluate, capacity


class Lab(TestCase):
    def test_reject(self):
        for scenario in ("live", "duplicate", "gap", "future", "bad"):
            p, calendar, cutoff = fixture()
            rows = p["data"]["candles"]
            if scenario == "live":
                p["mode"] = "real"
            if scenario == "duplicate":
                rows.append(rows[0])
            if scenario == "gap":
                rows.pop()
            if scenario == "future":
                cutoff -= timedelta(days=1)
            if scenario == "bad":
                rows[0][4] = -1
            with self.assertRaises(ValueError):
                decode_fixture(p, calendar, cutoff)

    def test_walk_forward(self):
        _, bars = decode_fixture(*fixture())
        a = evaluate(bars)
        self.assertFalse(a["approved"])
        self.assertTrue(0 <= a["brier"] <= 1)
        bars[126] = replace(bars[126], opened=bars[126].opened * 1.1)
        b = evaluate(bars)
        self.assertEqual(a["observations"][:8], b["observations"][:8])
        bars[0] = replace(bars[0], available=bars[0].available + timedelta(days=1))
        with self.assertRaises(ValueError):
            evaluate(bars)

    def test_limits(self):
        params = dict(
            entry=1000,
            stop=900,
            fees=5,
            gap=20,
            cash=10000,
            approved=500,
            remaining=300,
            group_room=8000,
        )
        self.assertEqual(capacity(**params), 2)
        for k in ("remaining", "approved", "group_room", "cash", "stop"):
            self.assertEqual(capacity(**{**params, k: 0}), 0)
