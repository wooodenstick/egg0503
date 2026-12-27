import os
import unittest
import tempfile
from pathlib import Path
import simulation as sim


class Engine(unittest.TestCase):
    def setUp(self):
        self.rows, self.book, *_ = sim.review(sim.FIRST, [], sim.DEFAULT, "Normal")
        self.row = self.rows[0]
        self.h = sim.enter(self.row, 1, sim.FIRST, "fixture")

    def test_costs_and_cash_conservation(self):
        exit = sim.close(self.h, sim.FIRST, self.h["entry"], "test")
        book = sim.portfolio(sim.FIRST, [self.h, exit])
        self.assertEqual(book["cash"], sim.CAPITAL - 2 * sim.fee(self.h["entry"]))
        self.assertEqual(book["cash"] - sim.CAPITAL, book["realised"])
        self.assertEqual(book["risk"], 0)

    def test_limits_over_all_sessions(self):
        for t in range(sim.FIRST, sim.LIMIT + 1):
            rows = sim.review(t, [], sim.DEFAULT, "Normal")[0]
            for r in rows:
                self.assertLessEqual(r["stressLoss"], sim.DEFAULT["risk"] * 100)
                self.assertLessEqual(r["debit"], sim.DEFAULT["allocation"] * 100)
                self.assertEqual(bool(r["q"]), not r["issues"])
                self.assertLessEqual(r["q"], r["liquidity"] // 100)

    def test_blocked(self):
        for mode in ("Stale", "Suspended", "Incomplete"):
            self.assertFalse(
                any(x["q"] for x in sim.review(90, [], sim.DEFAULT, mode)[0])
            )

    def test_size_guard(self):
        for q in (True, -1, 0, self.row["q"] + 1):
            with self.assertRaises(ValueError):
                sim.enter(self.row, q, 90, "")

    def test_aggregate(self):
        rs = sim.review(90, [self.h], dict(sim.DEFAULT, aggregate=1), "Normal")[0]
        self.assertFalse(any(x["q"] for x in rs))

    def test_gap(self):
        r = next(x for x in self.rows if x["symbol"] == "LUMA")
        h = sim.enter(r, 1, 90, "")
        h["stop"] = sim.BARS["LUMA"][94][0] + 1
        closed = sim.exit_check(h, 94)
        self.assertEqual(closed["fill"], h["stop"] - 1)

    def test_same_bar(self):
        o, high, low, *_ = sim.BARS[self.h["symbol"]][91]
        h = dict(self.h, stop=low, target=high)
        self.assertEqual(sim.exit_check(h, 91)["fill"], low)

    def test_no_future(self):
        for t in range(90, 181):
            self.assertTrue(all(x["end"] <= sim.DATES[t] for x in sim.experiment(t)))
        for t in (94, 95):
            r = sim.state(t, [], sim.DEFAULT, "Normal", [self.row.copy()], 1)
            self.assertEqual("outcome" in r["archive"][0], t == 95)

    @unittest.skipUnless(os.getenv("EGG_INTEGRATION") == "1", "disposable PostgreSQL")
    def test_sandbox(self):
        import app
        import psycopg
        import run_phase1

        def run(port, password):
            with psycopg.connect(
                host="127.0.0.1",
                port=port,
                dbname="postgres",
                user="egg_admin",
                password=password,
                autocommit=True,
            ) as db:
                db.execute(app.SQL)
                db.execute("SET ROLE lab_writer")
                app.begin(db)

                def op(action, **kw):
                    with db.transaction():
                        app.apply(
                            db,
                            app.Action(
                                revision=app.current(db)[-1], action=action, **kw
                            ),
                        )
                    return app.read(db)

                s = self.row["symbol"]
                with self.assertRaises(app.HTTPException):
                    app.apply(db, app.Action(revision=0, action="advance"))
                with self.assertRaises(ValueError):
                    op("open", symbol=s, q=1)
                accepted = op("accept", symbol=s, q=1, note="test paper plan")
                self.assertFalse(accepted["book"]["positions"])
                opened = op("open", symbol=s, q=1)
                self.assertEqual(len(opened["book"]["positions"]), 1)
                self.assertTrue(opened["archive"][-10]["q"])
                with self.assertRaises(ValueError):
                    op("open", symbol=s, q=1)
                op("settings", mode="Stale", limits=sim.DEFAULT)
                with self.assertRaises(ValueError):
                    op("close", symbol=s)
                op("settings", mode="Normal", limits=sim.DEFAULT)
                op("close", symbol=s)
                self.assertEqual(len(op("note", symbol=s, note="test")["events"]), 4)
                for _ in range(5):
                    last = op("advance")
                self.assertIn("outcome", last["archive"][-1])
                with self.assertRaises(psycopg.errors.InsufficientPrivilege):
                    db.execute("DELETE FROM lab.archive")
                self.assertEqual(op("restart")["events"], [])
                self.assertEqual(
                    db.execute("SELECT to_regclass('egg.review')").fetchone()[0], None
                )

        with tempfile.TemporaryDirectory(dir=Path.home()) as tmp:
            run_phase1.cluster(Path(tmp), None, maintenance=run)
