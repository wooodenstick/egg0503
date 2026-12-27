import unittest
from types import SimpleNamespace
from unittest.mock import patch
import simulation as sim
import decisions


class Decisions(unittest.TestCase):
    def setUp(self):
        self.r = next(
            x for x in sim.review(90, [], sim.DEFAULT, "Normal")[0] if x["q"] > 2
        )

    def act(self, action, events=(), t=90, mode="Normal", rev=1, **kw):
        values = dict(
            action=action,
            symbol=self.r["symbol"],
            q=2,
            note="Test assumption",
            method=self.r["signals"][0],
        )
        values.update(kw)
        return decisions.transition(
            t, list(events), sim.DEFAULT, mode, rev, SimpleNamespace(**values)
        )[0]

    def test_no_direct_entry(self):
        with self.assertRaises(ValueError):
            self.act("open")
        for action in ("defer", "reject", "investigate", "note", "accept"):
            e = self.act(action)
            self.assertEqual(sim.portfolio(90, [e])["positions"], [])
            if action != "accept":
                with self.assertRaises(ValueError):
                    self.act("open", [e], rev=2)

    def test_plan_requires_fresh_size_and_evidence(self):
        e = self.act("accept")
        self.assertEqual(self.act("open", [e], rev=2)["q"], 2)
        for change in ({"q": 1}, {"rev": 3}, {"mode": "Stale"}, {"t": 91}):
            with self.assertRaises(ValueError):
                self.act("open", [e], **{"rev": 2, **change})
        for mode in ("Stale", "Suspended", "Incomplete"):
            with self.assertRaises(ValueError):
                self.act("accept", mode=mode)

    def test_revisions(self):
        h = sim.enter(self.r, 3, 90, "initial")
        for t, stop in [
            (90, h["stop"] + 1),
            (91, h["stop"] - 1),
            (91, sim.price(h["symbol"], 91)),
        ]:
            with self.assertRaises(ValueError):
                self.act("revise", [h], t=t, q=stop)
        new = self.act("revise", [h], t=91, q=sim.price(h["symbol"], 91) - 1)
        current = sim.portfolio(91, [h, new])["positions"][0]
        self.assertEqual(current["stop"], new["stop"])
        self.assertLessEqual(new["loss"], h["originalRisk"])
        self.assertEqual(h["snapshot"]["stop"], h["stop"])

    def test_suspend_requires_new_evidence_then_approval(self):
        e = self.act("suspend")
        for action in ("approve", "revalidate"):
            with self.assertRaises(ValueError):
                self.act(action, [e], t=91)
        rs = sim.review(91, [e], sim.DEFAULT, "Normal")[0]
        self.assertFalse(any(e["method"] in r["signals"] for r in rs))
        with patch(
            "backtest.simulate",
            return_value=dict(net=-1, trades=12, start="a", end="b"),
        ):
            failed = self.act("revalidate", [e], t=104)
            with self.assertRaises(ValueError):
                self.act("approve", [e, failed], t=104)
        with patch(
            "backtest.simulate", return_value=dict(net=1, trades=12, start="a", end="b")
        ):
            passed = self.act("revalidate", [e], t=104)
            with self.assertRaises(ValueError):
                self.act("approve", [e, passed], t=105)
            self.assertEqual(self.act("approve", [e, passed], t=104)["type"], "Approve")
