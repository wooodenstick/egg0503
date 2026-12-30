"""All prices and events in these tests are synthetic."""

from datetime import datetime, timedelta
import gzip
import json
import os
import unittest
from unittest.mock import patch

import market as m
import history

END = datetime(2025, 1, 2, 15, 30, tzinfo=m.IST)
DAY = END.date()
START = END - timedelta(hours=6)
BAR = [START.isoformat(), 11, 14, 10, 12, 100, 0]
SLOT = dict(
    exchange="NSE",
    start_time=int(START.timestamp() * 1000),
    end_time=int(END.timestamp() * 1000),
)
ITEM = dict(
    instrument_key="NSE_EQ|INE839G01010",
    exchange="NSE",
    isin="INE839G01010",
    trading_symbol="TEST",
    instrument_type="EQ",
    segment="NSE_EQ",
)


class Checks(unittest.TestCase):
    def test_isin(self):
        self.assertTrue(m.valid_isin(ITEM["isin"]))
        for code in ("INE839G01011", "US4567881085", "", None):
            self.assertFalse(m.valid_isin(code))

    def test_mismatch(self):
        with self.assertRaises(ValueError):
            m.listing(ITEM, "BSE")
        with self.assertRaises(ValueError):
            m.listing(dict(ITEM, instrument_key="NSE_EQ|INVALID"), "NSE")

    def test_index(self):
        row = dict(
            ITEM, segment="NSE_INDEX", isin=None, instrument_key="NSE_INDEX|TEST"
        )
        self.assertIsNone(m.listing(row, "NSE")[2])

    def test_special_session(self):
        self.assertEqual(m.session(SLOT, DAY), (START, END))
        with self.assertRaises(ValueError):
            m.session(SLOT, DAY + timedelta(days=1))

    def test_invalid_bars(self):
        for bars in (
            [],
            [BAR, BAR],
            [BAR[:2] + [9] + BAR[3:]],
            [BAR[:5] + [-1]],
            [BAR[:4] + [False] + BAR[5:]],
        ):
            with self.assertRaises(ValueError):
                m.daily(bars, DAY, END, END)

    def test_incomplete(self):
        with self.assertRaises(ValueError):
            m.daily([BAR], DAY, END, START)
        self.assertEqual(m.daily([BAR], DAY, END, END), tuple(BAR[1:6]))

    def test_rollups(self):
        d = DAY + timedelta(days=1)
        bars = {d: (12, 15, 11, 14, 110), DAY: tuple(BAR[1:6])}
        for freq in ("week", "month"):
            self.assertEqual(m.aggregate(bars, [DAY, d], freq), (11, 15, 10, 14, 210))
            with self.assertRaises(ValueError):
                m.aggregate({d: bars[d]}, [DAY, d], freq)

    def test_token_boundary(self):
        with self.assertRaises(ValueError):
            m.fetch(m.WIKI, "test")

    def test_closed(self):
        from unittest.mock import MagicMock

        db = MagicMock()
        db.execute.return_value.fetchone.return_value = ("NSE", None, "IDX")
        with patch.object(m, "request_data", return_value=(1, END, [])):
            with self.assertRaisesRegex(ValueError, "closed"):
                history.ingest(db, 1, ["test"], DAY, DAY, "test")

    @unittest.skipUnless(
        os.getenv("EGG_INTEGRATION") == "1", "requires local PostgreSQL 16"
    )
    def test_database(self):
        import run_phase1 as runner
        import tempfile
        from pathlib import Path

        bar = BAR.copy()
        action = dict(
            name="Split", expiry_date="02 Jan 2025", ratio="1:2", event_details=[]
        )

        def fake(url, token=None):
            if url.startswith(m.ASSETS):
                return gzip.compress(json.dumps([ITEM]).encode(), mtime=0), END
            if "timings" in url:
                data = [SLOT]
            elif "holidays" in url:
                data = []
            elif "corporate-actions" in url:
                data = [action]
            elif "profile" in url:
                data = {"sector": "Fixture"}
            else:
                self.assertIn("NSE_EQ%7C", url)
                data = {"candles": [bar]}
            return json.dumps(dict(status="success", data=data)).encode(), END

        def work(db):
            mid, _, _ = m.master(db, "NSE")
            for _ in range(2):
                history.ingest(db, mid, [ITEM["instrument_key"]], DAY, DAY, "fixture")
            self.assertEqual(
                db.execute("SELECT count(*) FROM egg.daily").fetchone(), (1,)
            )
            bar[4] = 13
            history.ingest(db, mid, [ITEM["instrument_key"]], DAY, DAY, "fixture")
            self.assertEqual(
                db.execute("SELECT c FROM egg.daily ORDER BY receipt").fetchall(),
                [(12,), (13,)],
            )
            self.assertEqual(
                db.execute("SELECT count(*) FROM egg.actions").fetchone(), (1,)
            )
            with self.assertRaises(TimeoutError), db.transaction(), patch.object(
                m, "fetch", side_effect=TimeoutError
            ):
                history.ingest(db, mid, [ITEM["instrument_key"]], DAY, DAY, "fixture")
            self.assertEqual(
                db.execute("SELECT count(*) FROM egg.daily").fetchone(), (2,)
            )
            import psycopg

            with self.assertRaises(
                psycopg.errors.InsufficientPrivilege
            ), db.transaction():
                db.execute("UPDATE egg.receipt SET scope='unexpected'")
            first, stamp = db.execute(
                "SELECT id,recorded FROM egg.review ORDER BY id LIMIT 1"
            ).fetchone()
            with self.assertRaises(ValueError):
                history.replay(db, first, stamp - timedelta(microseconds=1))
            self.assertEqual(history.replay(db, first, stamp)[0][DAY][3], 12)
            action["ratio"] = "1:3"
            result = history.ingest(
                db,
                mid,
                [ITEM["instrument_key"]],
                DAY,
                DAY,
                "fixture",
                with_profile=True,
            )[0]
            self.assertEqual(
                db.execute("SELECT count(DISTINCT actions) FROM egg.review").fetchone(),
                (2,),
            )
            self.assertEqual(
                db.execute(
                    "SELECT sector,c FROM egg.observations WHERE review=%s",
                    (result["review"],),
                ).fetchone(),
                ("Fixture", 13),
            )
            self.assertEqual(runner.audit(db)["incomplete_days"], 0)
            self.assertIn(
                "rename_review",
                history.identity_flags(db, -1, "k", "NSE", "OTHER", ITEM["isin"]),
            )
            self.assertIn(
                "symbol_reuse_review",
                history.identity_flags(db, -1, "k", "NSE", "TEST", "INE081A01012"),
            )
            previous = DAY - timedelta(days=1)
            index = dict(
                ITEM,
                segment="NSE_INDEX",
                instrument_key="NSE_INDEX|Fixture Index",
                trading_symbol="INDEX",
                instrument_type="INDEX",
                isin=None,
            )
            calls = []

            def batch(url, token=None):
                calls.append(url)
                if url.startswith(m.ASSETS):
                    return (
                        gzip.compress(json.dumps([ITEM, index]).encode(), mtime=0),
                        END,
                    )
                if "timings" in url and str(previous) in url:
                    earlier = dict(
                        SLOT,
                        start_time=SLOT["start_time"] - 86400000,
                        end_time=SLOT["end_time"] - 86400000,
                    )
                    return (
                        json.dumps(dict(status="success", data=[earlier])).encode(),
                        END,
                    )
                if "NSE_INDEX" in url:
                    self.assertIn("NSE_INDEX%7CFixture%20Index", url)
                    prior = [(START - timedelta(days=1)).isoformat(), *BAR[1:]]
                    return (
                        json.dumps(
                            dict(status="success", data={"candles": [BAR, prior]})
                        ).encode(),
                        END,
                    )
                return fake(url, token)

            with patch.object(m, "fetch", side_effect=batch):
                new_mid, _, _ = m.master(db, "NSE")
                equity, benchmark = history.ingest(
                    db,
                    new_mid,
                    [ITEM["instrument_key"], index["instrument_key"]],
                    previous,
                    DAY,
                    "fixture",
                )
            self.assertEqual(sum("timings" in url for url in calls), 2)
            self.assertEqual(sum("corporate-actions" in url for url in calls), 1)
            self.assertEqual(benchmark["observed"], 2)
            self.assertEqual(equity["observed"], 1)
            self.assertIn("missing:" + str(previous), equity["flags"])
            with self.assertRaisesRegex(ValueError, "incomplete coverage"):
                history.replay(db, equity["review"], datetime.now(m.IST))
            self.assertEqual(runner.audit(db)["incomplete_days"], 1)
            import research_inputs

            def extra(url, token=None):
                if "news?" in url:
                    data = {
                        equity["key"]: [
                            dict(
                                article_link="https://example.org/fixture",
                                published_time=int(END.timestamp() * 1000),
                                heading="excluded_news_text",
                            )
                        ]
                    }
                else:
                    data = dict(
                        type="consolidated",
                        time_period="quarterly",
                        units_in="crore",
                        income_statement=[
                            dict(
                                category="revenue",
                                history=[dict(period="test", value=20.25)],
                            )
                        ],
                    )
                return json.dumps(dict(status="success", data=data)).encode(), END

            with patch.object(m, "fetch", side_effect=extra):
                research_inputs.capture(db, equity, "fixture")
            packet = dict(
                db.execute(
                    "SELECT kind,details FROM egg.supplement WHERE review=%s",
                    (equity["review"],),
                ).fetchall()
            )
            self.assertEqual(packet["news"]["count"], 1)
            self.assertEqual(packet["income"]["facts"][0]["revenue"], "20.25")
            self.assertIsNone(packet["income"]["facts"][0]["profit"])
            self.assertNotIn("excluded_news_text", str(packet))

        with tempfile.TemporaryDirectory(dir=Path.home()) as tmp, patch.object(
            m, "fetch", side_effect=fake
        ):
            runner.cluster(Path(tmp), work)
