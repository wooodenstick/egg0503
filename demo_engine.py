"""No network, broker code, file system persistence or server credentials."""

import json
from types import SimpleNamespace
import simulation as sim
import decisions
import backtest


def initialise():
    global t, limits, mode, rev, events, archive, reports, prints
    t, limits, mode, rev = sim.FIRST, sim.DEFAULT, "Normal", 1
    events, archive, reports, prints = [], [], [], {}
    file_rows()


def file_rows():
    for r in reversed(sim.review(t, events, limits, mode)[0]):
        archive.insert(0, dict(r, revision=rev, record=len(archive) + 1))


def state():
    return {
        **sim.state(t, events, limits, mode, [dict(x) for x in archive], rev),
        "token": "fictional",
    }


def dispatch(path, body):
    global t, limits, mode, rev, events, archive, reports
    if body is not None and body.get("revision") != rev:
        raise ValueError("Reload the demo before continuing.")
    if path == "editions":
        if body is None:
            return list(reversed(prints.values()))
        prints.setdefault((rev, body["edition"]), dict(body, date=sim.DATES[t]))
        return {"recorded": True}
    if path == "backtests":
        return [
            dict(id=r["record"], asof=r["asof"], revision=r["revision"], slip=r["slip"])
            for r in reversed(reports)
        ]
    if path.startswith("backtests/"):
        return reports[int(path.split("/")[-1]) - 1]
    if path == "backtest":
        report = dict(
            backtest.run(t, tuple(sorted(limits.items())), body["slippage"]),
            revision=rev,
            code=engine_id,
            record=len(reports) + 1,
            rules=sim.methods.catalog(),
        )
        reports.append(report)
        return report
    if path != "lab":
        raise ValueError("This feature requires the local installation.")
    if body is not None:
        args = dict(symbol="", note="", method="", quote="", q=0)
        args.update(body)
        cmd = SimpleNamespace(**args)
        if cmd.action == "restart":
            t, limits, mode = sim.FIRST, sim.DEFAULT, "Normal"
            rev += 1
            events, archive, reports = [], [], []
            file_rows()
        else:
            for e in decisions.transition(t, events, limits, mode, rev, cmd):
                rev += 1
                if e["type"] == "Next":
                    t = e["t"]
                elif e["type"] == "Settings":
                    mode, limits = e["mode"], e["limits"]
                else:
                    events.append(e)
            if cmd.action not in decisions.MEMOS:
                file_rows()
    return state()


def answer(raw):
    req = json.loads(raw)
    return json.dumps(dispatch(req["path"], req.get("body")), allow_nan=False)


initialise()
