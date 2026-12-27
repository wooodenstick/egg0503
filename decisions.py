"""Pure paper-only transitions shared by PostgreSQL and the isolated web demo."""

import simulation as sim
import risk
import backtest

MEMOS = {"note", "skip", "highlight", "defer", "reject", "investigate", "lesson"}
EVENTS = {m.title() for m in MEMOS} | {
    "Open",
    "Close",
    "Reduce",
    "Accept",
    "Revise",
    "Suspend",
    "Revalidate",
    "Approve",
}


def transition(t, events, limits, mode, rev, cmd):
    changes = []
    emit = changes.append
    if cmd.action == "settings":
        values = cmd.limits
        if (
            cmd.mode not in ("Normal", "Stale", "Incomplete", "Suspended")
            or not values
            or values.keys() != sim.DEFAULT.keys()
            or any(x < 1 or x > sim.CAPITAL // 100 for x in values.values())
        ):
            raise ValueError(
                "Enter positive whole-rupee limits within the starting balance."
            )
        emit(dict(type="Settings", mode=cmd.mode, limits=values, t=t))
    elif cmd.action == "advance":
        if t >= sim.LIMIT:
            raise ValueError("End of the simulation. Start a fresh run.")
        if mode in ("Stale", "Incomplete"):
            raise ValueError("Restore data coverage first.")
        for h in sim.portfolio(t, events)["positions"]:
            exit_event = sim.exit_check(h, t + 1)
            if exit_event:
                emit(exit_event)
        emit(dict(type="Next", t=t + 1))
    elif cmd.action in {"suspend", "revalidate", "approve"}:
        if cmd.method not in backtest.KEYS or not cmd.note.strip():
            raise ValueError("Identify a method and document the evidence.")
        prior = next((e for e in reversed(events) if e.get("method") == cmd.method), {})
        kind = cmd.action.title()
        test = {}
        if kind == "Suspend":
            if prior.get("type") in ("Suspend", "Revalidate"):
                raise ValueError("Already suspended.")
        else:
            if mode != "Normal" or prior.get("type") not in ("Suspend", "Revalidate"):
                raise ValueError(
                    "Revalidation requires normal coverage and a suspended method."
                )
            if kind == "Revalidate":
                if t - prior["since"] < 5:
                    raise ValueError(
                        "Wait for five new completed sessions after suspension."
                    )
                result = backtest.simulate(
                    cmd.method, prior["since"] + 1, t, limits, 10
                )
                test = dict(
                    net=result["net"],
                    trades=result["trades"],
                    start=result["start"],
                    end=result["end"],
                    passed=result["net"] > 0 and result["trades"] >= 3,
                )
            elif (
                prior["type"] != "Revalidate"
                or not prior["test"]["passed"]
                or prior["t"] != t
                or prior["limits"] != limits
            ):
                raise ValueError("A fresh passing revalidation is required.")
        emit(
            dict(
                type=kind,
                t=t,
                method=cmd.method,
                symbol=cmd.method,
                note=cmd.note.strip(),
                since=t if kind == "Suspend" else prior["since"],
                test=test,
                limits=limits,
            )
        )
    else:
        if cmd.symbol not in sim.META:
            raise ValueError("Select a simulation instrument.")
        rows, book, *_ = sim.review(t, events, limits, mode)
        row = next(r for r in rows if r["symbol"] == cmd.symbol)
        note = cmd.note.strip()
        if cmd.action == "open":
            last = events[-1] if events else {}
            if (
                last.get("type") != "Accept"
                or last.get("decision") != row["id"]
                or last["q"] != cmd.q
                or last.get("snapshot") != row
                or last.get("acceptedAt") != rev
            ):
                raise ValueError(
                    "Accept this exact plan at the current revision first."
                )
            item = sim.enter(row, cmd.q, t, last["note"])
        elif cmd.action in ("close", "reduce"):
            h = next((h for h in book["positions"] if h["symbol"] == cmd.symbol), None)
            if not h or mode in ("Incomplete", "Stale"):
                raise ValueError(
                    "A current simulated quote and open position are required."
                )
            item = (
                sim.reduce_position(h, t, cmd.q, note)
                if cmd.action == "reduce"
                else sim.close(h, t, row["p"], "Manual paper exit", note)
            )
        elif cmd.action == "revise":
            h = next((x for x in book["positions"] if x["symbol"] == cmd.symbol), None)
            if not h or not note or mode != "Normal" or t <= h.get("revised", h["t"]):
                raise ValueError(
                    "A later session, current evidence and a reason are required."
                )
            stop = cmd.q
            if not h["stop"] < stop < h["mark"]:
                raise ValueError(
                    "Only a tighter stop below the current price is allowed."
                )
            stress = risk.stress_price(stop, sim.BARS[cmd.symbol], t)
            remaining = h.get("originalRisk", 0) - h.get("debited", 0)
            gross = stress * h["q"]
            loss = max(0, h["debit"] - gross + sim.fee(gross))
            if stress < h["stress"] or loss > remaining:
                raise ValueError("This change would increase the original stress risk.")
            item = dict(
                type="Revise",
                symbol=cmd.symbol,
                t=t,
                note=note,
                decision=h["decision"],
                snapshot=row,
                stop=stop,
                previous=h["stop"],
                stress=stress,
                loss=loss,
            )
        elif cmd.action in MEMOS or cmd.action == "accept":
            if not note:
                raise ValueError("Enter your reasoning first.")
            if cmd.action == "accept" and not 1 <= cmd.q <= row["q"]:
                raise ValueError("The risk gate blocks this quantity.")
            if cmd.action == "highlight" and not cmd.quote.strip():
                raise ValueError("Select a passage first.")
            item = dict(
                **(dict(q=cmd.q, acceptedAt=rev + 1) if cmd.action == "accept" else {}),
                **(dict(quote=cmd.quote) if cmd.action == "highlight" else {}),
                type=cmd.action.title(),
                t=t,
                symbol=cmd.symbol,
                note=note,
                decision=row["id"],
                snapshot=row,
            )
        else:
            raise ValueError("Unsupported action")
        emit({**item, "sourceRevision": rev})

    return changes
