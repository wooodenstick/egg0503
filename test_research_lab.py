"""No real exchange inputs or order execution."""

import unittest
from unittest.mock import patch
import simulation as s
import backtest as bt
import local_review as ai
import risk
import methods


class ResearchTests(unittest.TestCase):
    def setUp(self):
        self.rows, self.book, *_ = s.review(90, [], s.DEFAULT, "Normal")
        self.r = self.rows[0]
        self.h = s.enter(self.r, 10, 90, "experiment")

    def test_catalog_and_no_future_events(self):
        signals = set()
        for t in range(15, 181):
            for r in s.scan(t)[0]:
                signals.update(r["signals"])
                if r["eventDate"]:
                    self.assertLessEqual(r["eventDate"], s.DATES[t])
                self.assertEqual(len(r["signals"]), len(set(r["signals"])))
                if r["kind"] == "ETF":
                    self.assertTrue(set(r["signals"]) <= {"etf"})
        self.assertEqual(signals, set(bt.KEYS))
        self.assertEqual(len(signals), 10)

    def test_no_lookahead(self):
        old = bt.simulate("union", 65, 90, s.DEFAULT)
        s.scan.cache_clear()
        data = {k: v[:91] for k, v in s.BARS.items()}
        with patch.object(s, "BARS", data):
            self.assertEqual(old, bt.simulate("union", 65, 90, s.DEFAULT))
        s.scan.cache_clear()

    def test_drawdown_limits(self):
        for k in ("daily", "weekly", "drawdown"):
            b = {
                **self.book,
                "losses": dict(self.book["losses"], **{k: s.DEFAULT[k] * 100}),
            }
            p = s.proposal(s.scan(90)[0][0], s.DEFAULT, b, "Normal")
            self.assertEqual(p["q"], 0)
            self.assertIn(k, p["binding"])

    def test_etf_overlap(self):
        self.assertTrue(risk.overlaps("BASK", "MESA"))
        self.assertFalse(risk.overlaps("BASK", "LUMA"))
        self.assertTrue(risk.correlated("BASK", "ORIN", s.BARS, 90))
        fund = next(x for x in self.rows if x["symbol"] == "BASK")
        cap, _, cluster = risk.capacity(
            fund,
            s.DEFAULT,
            dict(
                self.book,
                positions=[dict(symbol="MESA", sector="Industrials", value=50000)],
            ),
            s.BARS,
        )
        self.assertEqual(cluster, ["MESA"])
        self.assertEqual(cap["correlated"], s.DEFAULT["correlated"] * 100 - 50000)

    def test_high_correlation(self):
        self.assertTrue(
            risk.correlated("A", "B", {"A": s.BARS["NERA"], "B": s.BARS["NERA"]}, 90)
        )
        with self.assertRaises(ValueError):
            risk.returns([], 90)

    def test_partial_basis(self):
        h = s.portfolio(90, [self.h])["positions"][0]
        reduction = s.reduce_position(h, 90, 3, "Risk reduction")
        b = s.portfolio(90, [self.h, reduction])
        remain = b["positions"][0]
        self.assertEqual(remain["q"], 7)
        self.assertEqual(remain["debit"] + reduction["basis"], h["debit"])
        self.assertEqual(remain["debited"], -reduction["pnl"])
        self.assertEqual(b["curve"][-1], s.CAPITAL + b["realised"] + b["unrealised"])
        final = s.close(remain, 90, remain["mark"], "test")
        result = s.portfolio(90, [self.h, reduction, final])
        self.assertEqual(result["cash"], s.CAPITAL + result["realised"])
        self.assertIn(h["symbol"], result["cooldown"])
        for q in (0, 10, 11):
            with self.assertRaises(ValueError):
                s.reduce_position(h, 90, q, "test")

    def test_adverse_fill(self):
        self.assertGreater(bt.mark_fill(10803, 10, True), 10803)
        self.assertLess(bt.mark_fill(10803, 10, False), 10803)
        self.assertEqual(bt.mark_fill(10803, 0, True), 10803)
        with self.assertRaises(ValueError):
            bt.simulate("event", 33, 44, s.DEFAULT, -1)

    def test_partitions_and_ledger(self):
        data = bt.run(90, tuple(s.DEFAULT.items()), 10)
        self.assertEqual(len(data["trials"]), 11)
        for trial in data["trials"]:
            result = trial["test"]
            self.assertLess(trial["training"]["end"], trial["validation"]["start"])
            self.assertLess(trial["validation"]["end"], result["start"])
            self.assertEqual(result["net"], result["gross"] - result["costs"])
            self.assertEqual(result["net"], sum(x["pnl"] for x in result["fills"]))
            self.assertEqual(result["curve"][-1], s.CAPITAL + result["net"])
            for f in result["fills"]:
                self.assertTrue(
                    result["start"] <= f["start"] <= f["end"] <= result["end"]
                )
        for fold in data["folds"]:
            self.assertLess(fold["selectedThrough"], fold["start"])
            self.assertLessEqual(fold["end"], s.DATES[90])

    def test_zero_and_capacity(self):
        r = bt.simulate("cash", 65, 90, s.DEFAULT)
        self.assertEqual(r["net"], 0)
        self.assertIsNone(r["sharpe"])
        self.assertIsNone(r["win"])
        for key in ("deployment", "correlated", "sector"):
            self.assertFalse(
                any(
                    r["q"]
                    for r in s.review(90, [], dict(s.DEFAULT, **{key: 1}), "Normal")[0]
                )
            )

    def test_model_boundary(self):
        row = dict(self.r, token="not for inference", note="secret note")
        with patch.object(ai, "run", return_value=(1, 1)) as worker:
            x = ai.review(row)
            self.assertNotIn("secret note", worker.call_args.args[0])
            self.assertNotIn("not for inference", worker.call_args.args[0])
            self.assertEqual(x["source"], "Market")
            self.assertNotIn("q", x)

    def test_model_invalid(self):
        ai.run.cache_clear()
        with patch.object(ai.subprocess, "run") as worker:
            worker.return_value.stdout = "4"
            with self.assertRaises(ValueError):
                ai.review(self.r)

    def test_disjoint_sector_budget(self):
        p = s.proposal(s.scan(90)[0][0], dict(s.DEFAULT, risk=100), self.book, "Normal")
        self.assertLessEqual(p["stressLoss"], 10000)
        self.assertLess(p["q"], self.r["q"])
