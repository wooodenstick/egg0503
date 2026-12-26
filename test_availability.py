import unittest
from datetime import datetime, timedelta, timezone

from availability import timing_blocks


class AvailabilityTests(unittest.TestCase):
    def setUp(self):
        self.cutoff = datetime(2025, 1, 1, 10, tzinfo=timezone.utc)
        self.tick = timedelta(microseconds=1)
        self.inputs = dict(
            observed_at=self.cutoff - 2 * self.tick,
            available_at=self.cutoff - self.tick,
            received_at=self.cutoff,
            cutoff=self.cutoff,
        )

    def check(self, **changes):
        return timing_blocks(**(self.inputs | changes))

    def test_same_instant_in_india(self):
        ist = timezone(timedelta(hours=5, minutes=30))
        self.assertEqual(self.check(cutoff=self.cutoff.astimezone(ist)), ())

    def test_late_arrival(self):
        self.assertEqual(
            self.check(received_at=self.cutoff + self.tick), ("not_yet_received",)
        )

    def test_correction_does_not_rewrite_original(self):
        later = self.cutoff + self.tick
        revision = dict(available_at=later, received_at=later)
        self.assertEqual(
            self.check(**revision), ("not_yet_available", "not_yet_received")
        )
        self.assertEqual(self.check(**revision, cutoff=later), ())
        self.assertEqual(self.check(), ())

    def test_incomplete(self):
        self.assertIn(
            "observation_incomplete", self.check(cutoff=self.cutoff - 3 * self.tick)
        )

    def test_unknown_publication(self):
        self.assertEqual(self.check(available_at=None), ("missing_timestamp",))

    def test_naive_times(self):
        for field in self.inputs:
            with self.subTest(field=field):
                self.assertEqual(
                    self.check(**{field: self.cutoff.replace(tzinfo=None)}),
                    ("invalid_timestamp",),
                )

    def test_impossible_order(self):
        self.assertEqual(
            self.check(received_at=self.cutoff - 2 * self.tick),
            ("inconsistent_chronology",),
        )
        self.assertEqual(
            self.check(observed_at=self.cutoff), ("inconsistent_chronology",)
        )
