"""Offline boundary tests. No provider traffic or real price observations."""

import unittest
from datetime import timedelta
from decimal import Decimal
import quality as q
from test_market import SLOT, DAY, BAR, END, START


class QualityTests(unittest.TestCase):
    def setUp(self):
        self.holiday = dict(
            date=str(DAY),
            holiday_type="TRADING_HOLIDAY",
            closed_exchanges=["NSE"],
            open_exchanges=[],
        )
        self.calendar = {DAY: (START, END)}
        self.next = DAY + timedelta(days=1)
        self.bars = {DAY: (10, 12, 8, 10, 50), self.next: (5, 6, 4, 5, 100)}

    def test_not_inferred_weekday(self):
        self.assertEqual(q.calendar_day("NSE", DAY, [], []), ("unknown", None))

    def test_venue_holiday(self):
        self.assertEqual(
            q.calendar_day("NSE", DAY, [], [self.holiday]), ("closed", None)
        )
        self.assertEqual(
            q.calendar_day("BSE", DAY, [], [self.holiday]), ("unknown", None)
        )

    def test_contradictory_session(self):
        with self.assertRaisesRegex(ValueError, "conflicting"):
            q.calendar_day("NSE", DAY, [SLOT], [self.holiday])

    def test_exceptional_session(self):
        h = dict(self.holiday, closed_exchanges=[], open_exchanges=[SLOT])
        self.assertEqual(
            q.calendar_day("NSE", DAY, [SLOT], [h]), ("special", (START, END))
        )
        with self.assertRaises(ValueError):
            q.calendar_day("NSE", DAY, [dict(SLOT, end_time=SLOT["end_time"] - 1)], [h])

    def test_multiple_sessions(self):
        with self.assertRaises(ValueError):
            q.calendar_day("NSE", DAY, [SLOT, SLOT], [])

    def test_candle_on_holiday(self):
        with self.assertRaises(ValueError):
            q.validate_window([BAR], {DAY: None}, END, False)

    def test_missing(self):
        self.assertIn(
            f"missing:{DAY}", q.validate_window([], self.calendar, END, False)[1]
        )

    def test_volume(self):
        row = BAR[:5] + [0]
        self.assertTrue(q.validate_window([row], self.calendar, END, False)[1])
        self.assertFalse(q.validate_window([row], self.calendar, END, True)[1])

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            q.validate_window([BAR, BAR], self.calendar, END, False)

    def test_range_gap(self):
        later = END + timedelta(days=1)
        self.calendar[self.next] = (START + timedelta(days=1), later)
        row = [self.next.isoformat() + "T00:00:00+05:30", *self.bars[self.next]]
        _, flags = q.validate_window([row, BAR], self.calendar, later, False)
        self.assertIn(f"disjoint_ranges:{self.next}", flags)

    def test_action_review(self):
        event = dict(name="Split", expiry_date="02 Jan 2025", ratio="1:0")
        self.assertIn("action_ratio_unknown", q.inspect_actions([event], DAY, DAY))
        self.assertIn("action_date_unknown", q.inspect_actions([{}], DAY, DAY))
        self.assertFalse(q.inspect_actions([event], self.next, self.next))

    def test_exact_adjustment(self):
        converted = q.adjust_share_count(
            self.bars,
            self.next,
            old_shares=1,
            new_shares=2,
            basis="verified_unadjusted",
        )
        self.assertEqual(converted[DAY], converted[self.next])
        self.assertEqual(self.bars[DAY][0], 10)
        self.assertEqual(converted[DAY][0] * converted[DAY][-1], 500)

    def test_unknown_or_already_adjusted(self):
        for basis in ("unknown", "adjusted"):
            with self.assertRaises(ValueError):
                q.adjust_share_count(
                    self.bars, self.next, old_shares=1, new_shares=2, basis=basis
                )

    def test_comparison(self):
        other = {DAY: (10, 12, 8, Decimal("10.01"), 50)}
        self.assertEqual(
            q.compare_series(self.bars, other),
            {DAY: ["close"], self.next: ["coverage"]},
        )
