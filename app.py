"""Loopback-only research sandbox. Upstox access is restricted to staged evidence."""

from pathlib import Path
from threading import Lock
import os
import secrets
import hashlib
import subprocess
import webbrowser

import psycopg
from psycopg.types.json import Jsonb
from fastapi import FastAPI, Request, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, StrictInt
import uvicorn

import run_phase1 as runner
import simulation as sim
import backtest
import local_review

ROOT = Path.home() / ".golden-egg"
PUBLIC = Path(__file__).resolve().parent / "public"
PORT = int(os.getenv("GOLDEN_EGG_PORT", "8473"))
HOST = f"127.0.0.1:{PORT}"
TOKEN = secrets.token_urlsafe(32)
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
mutex = Lock()
SQL = """
CREATE SCHEMA IF NOT EXISTS lab;
CREATE TABLE IF NOT EXISTS lab.log(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, recorded timestamptz DEFAULT clock_timestamp(),
 payload jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS lab.archive(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, recorded timestamptz DEFAULT clock_timestamp(),
 revision bigint REFERENCES lab.log, payload jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS lab.experiments(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, recorded timestamptz DEFAULT clock_timestamp(),
 revision bigint REFERENCES lab.log, kind text NOT NULL, payload jsonb NOT NULL);
DO $$ BEGIN
 IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='lab_writer') THEN CREATE ROLE lab_writer NOLOGIN; END IF;
END $$;
GRANT USAGE ON SCHEMA lab TO lab_writer;
GRANT SELECT,INSERT ON ALL TABLES IN SCHEMA lab TO lab_writer;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA lab TO lab_writer;
"""


class Action(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: StrictInt
    action: str = Field(max_length=20)
    symbol: str = Field(default="", max_length=20)
    q: StrictInt = 0
    note: str = Field(default="", max_length=600)
    mode: str = ""
    limits: dict[str, StrictInt] | None = None


def log(db, item):
    return db.execute(
        "INSERT INTO lab.log(payload) VALUES (%s) RETURNING id", (Jsonb(item),)
    ).fetchone()[0]


def current(db):
    items = db.execute("SELECT id,payload FROM lab.log ORDER BY id").fetchall()
    t = sim.FIRST
    limits = sim.DEFAULT
    mode = "Normal"
    events = []
    for rev, e in items:
        if e["type"] == "Start":
            if e["version"] not in ("sim-1", sim.VERSION):
                raise RuntimeError("Simulation version mismatch")
            events = []
            t = sim.FIRST
            limits = sim.DEFAULT
            mode = "Normal"
        elif e["type"] == "Settings":
            limits = {**sim.DEFAULT, **e["limits"]}
            mode = e["mode"]
        elif e["type"] == "Next":
            t = e["t"]
        elif e["type"] in ("Open", "Close", "Reduce", "Note", "Skip"):
            events.append(e)
    return t, events, limits, mode, items[-1][0] if items else 0


def archive(db):
    t, events, limits, mode, rev = current(db)
    rows = sim.review(t, events, limits, mode)[0]
    with db.cursor() as cur:
        cur.executemany(
            "INSERT INTO lab.archive(revision,payload) VALUES(%s,%s)",
            [(rev, Jsonb(r)) for r in rows],
        )


def begin(db):
    log(db, dict(type="Start", version=sim.VERSION))
    archive(db)


def read(db):
    t, events, limits, mode, rev = current(db)
    rows = db.execute("""SELECT a.id,a.revision,a.payload FROM lab.archive a
        WHERE revision >= (SELECT max(id) FROM lab.log WHERE payload->>'type'='Start')
        ORDER BY revision DESC,id ASC""").fetchall()
    return sim.state(
        t,
        events,
        limits,
        mode,
        [dict(p, record=i, revision=v) for i, v, p in rows],
        rev,
    )


def apply(db, cmd):
    t, events, limits, mode, rev = current(db)
    if rev != cmd.revision:
        raise HTTPException(409, "Session changed. Refresh before trying again.")
    if cmd.action == "restart":
        begin(db)
        return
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
        log(db, dict(type="Settings", mode=cmd.mode, limits=values, t=t))
    elif cmd.action == "advance":
        if t >= sim.LIMIT:
            raise ValueError("End of the simulation. Start a fresh run.")
        if mode in ("Stale", "Incomplete"):
            raise ValueError("Restore data coverage first.")
        for h in sim.portfolio(t, events)["positions"]:
            exit_event = sim.exit_check(h, t + 1)
            if exit_event:
                log(db, exit_event)
        log(db, dict(type="Next", t=t + 1))
    else:
        if cmd.symbol not in sim.META:
            raise ValueError("Select a simulation instrument.")
        rows, book, *_ = sim.review(t, events, limits, mode)
        row = next(r for r in rows if r["symbol"] == cmd.symbol)
        note = cmd.note.strip()
        if cmd.action == "open":
            item = sim.enter(row, cmd.q, t, note)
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
        elif cmd.action in ("note", "skip"):
            if not note:
                raise ValueError("Enter your reasoning first.")
            item = dict(
                type=cmd.action.title(),
                t=t,
                symbol=cmd.symbol,
                note=note,
                decision=row["id"],
                snapshot=row,
            )
        else:
            raise ValueError("Unsupported action")
        log(db, {**item, "sourceRevision": rev})
        if cmd.action in ("note", "skip"):
            return
    archive(db)


@app.middleware("http")
async def local(request: Request, call_next):
    if request.headers.get("host") != HOST or request.headers.get(
        "sec-fetch-site", "none"
    ) not in ("none", "same-origin"):
        return FileResponse(PUBLIC / "index.html", status_code=403)
    if request.method != "GET" and (
        request.headers.get("origin") != "http://" + HOST
        or request.headers.get("x-lab-token") != TOKEN
    ):
        from fastapi.responses import Response

        return Response(status_code=403)
    response = await call_next(request)
    response.headers.update(
        {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
        }
    )
    return response


@app.get("/api/lab")
def lab():
    with mutex, app.state.db.transaction():
        return {**read(app.state.db), "token": TOKEN}


class Experiment(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: StrictInt
    slippage: StrictInt = Field(default=0, ge=0, le=100)


def snapshot(revision):
    with mutex, app.state.db.transaction():
        t, events, limits, mode, rev = current(app.state.db)
    if rev != revision:
        raise HTTPException(409, "Refresh the lab to use the latest snapshot.")
    return t, events, limits, mode


def save_report(revision, kind, report):
    code = hashlib.sha256()
    for filename in (
        "simulation.py",
        "risk.py",
        "methods.py",
        "backtest.py",
        "local_review.py",
    ):
        code.update(Path(__file__).with_name(filename).read_bytes())
    payload = {**report, "revision": revision, "code": code.hexdigest()}
    with mutex, app.state.db.transaction():
        if current(app.state.db)[-1] != revision:
            raise HTTPException(
                409, "Inputs changed during evaluation. Refresh the lab."
            )
        rid = app.state.db.execute(
            "INSERT INTO lab.experiments(revision,kind,payload) VALUES(%s,%s,%s) RETURNING id",
            (revision, kind, Jsonb(payload)),
        ).fetchone()[0]
    return dict(payload, record=rid)


@app.get("/api/backtests")
def experiments():
    with mutex, app.state.db.transaction():
        rows = app.state.db.execute(
            """SELECT id,payload->>'asof',payload->>'slip',revision
          FROM lab.experiments WHERE kind='test' AND revision >=
          (SELECT max(id) FROM lab.log WHERE payload->>'type'='Start') ORDER BY id DESC"""
        )
        return [dict(id=i, asof=d, slip=s, revision=r) for i, d, s, r in rows]


@app.get("/api/backtests/{rid}")
def previous_report(rid: int):
    with mutex, app.state.db.transaction():
        result = app.state.db.execute(
            """SELECT payload FROM lab.experiments WHERE id=%s AND kind='test'
         AND revision >= (SELECT max(id) FROM lab.log WHERE payload->>'type'='Start')""",
            (rid,),
        ).fetchone()
        if not result:
            raise HTTPException(404, "Experiment unavailable in this run.")
        return dict(result[0], record=rid)


@app.post("/api/backtest")
def experiment(request: Experiment):
    t, _, limits, _ = snapshot(request.revision)
    result = backtest.run(t, tuple(sorted(limits.items())), request.slippage)
    return save_report(
        request.revision, "test", {**result, "rules": sim.methods.catalog()}
    )


@app.post("/api/review/{symbol}")
def analyst(symbol: str, request: Experiment):
    t, _, _, mode = snapshot(request.revision)
    if mode in ("Incomplete", "Stale"):
        raise HTTPException(
            409, "Restore simulated evidence before requesting interpretation."
        )
    row = next((r for r in sim.scan(t)[0] if r["symbol"] == symbol), None)
    if not row:
        raise HTTPException(404, "Unknown simulated instrument.")
    try:
        return save_report(request.revision, "ai", local_review.review(row))
    except (OSError, ValueError, subprocess.SubprocessError):
        raise HTTPException(
            503, "Local inference unavailable. Review the evidence manually."
        ) from None


@app.post("/api/lab")
def update(cmd: Action):
    try:
        with mutex, app.state.db.transaction():
            apply(app.state.db, cmd)
            return {**read(app.state.db), "token": TOKEN}
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None


def staged(db):
    data = runner.audit(db)
    data["imports"] = []
    for rid, key, sector, flags, first, last, recorded in db.execute(
        """SELECT id,provider_key,sector,flags,first_day,last_day,recorded
            FROM egg.review ORDER BY id DESC LIMIT 30"""
    ):
        bars = db.execute(
            """SELECT day,state,present,o,h,l,c,volume FROM egg.observations
                        WHERE review=%s ORDER BY day""",
            (rid,),
        ).fetchall()
        data["imports"].append(
            dict(
                review=rid,
                key=key,
                sector=sector,
                flags=flags,
                first=first,
                last=last,
                recorded=recorded,
                sources=dict(
                    db.execute(
                        "SELECT kind,details FROM egg.supplement WHERE review=%s",
                        (rid,),
                    ).fetchall()
                ),
                bars=[
                    [
                        d,
                        state,
                        present,
                        *[str(v) if v is not None else None for v in values],
                    ]
                    for d, state, present, *values in bars
                ],
            )
        )
    return data


@app.post("/api/evidence")
def evidence():
    path = ROOT / "phase1"
    if not (path / "pg" / "PG_VERSION").exists():
        raise HTTPException(404, "The Phase 1 database has not been initialised.")
    try:
        return runner.cluster(path, staged)
    except Exception:
        raise HTTPException(
            503,
            "Cannot inspect staged data. Finish any import and retry the local audit.",
        ) from None


@app.get("/")
def home():
    return FileResponse(PUBLIC / "index.html")


app.mount("/assets", StaticFiles(directory=PUBLIC), name="assets")


def serve(port, password):
    with psycopg.connect(
        host="127.0.0.1",
        port=port,
        dbname="postgres",
        user="egg_admin",
        password=password,
        autocommit=True,
    ) as db:
        db.execute(SQL)
        db.execute("SET ROLE lab_writer")
        with db.transaction():
            if not current(db)[-1]:
                begin(db)
            elif not db.execute(
                "SELECT 1 FROM lab.archive WHERE payload->>'id' LIKE 'sim-2-%' LIMIT 1"
            ).fetchone():
                log(db, {"type": "Upgrade", "version": sim.VERSION})
                archive(db)
        app.state.db = db
        if os.getenv("EGG_OPEN") == "1":
            import threading

            threading.Timer(1.2, webbrowser.open, args=("http://" + HOST,)).start()
        uvicorn.run(
            app, host="127.0.0.1", port=PORT, access_log=False, proxy_headers=False
        )


if __name__ == "__main__":
    runner.cluster(ROOT / "simulation-v1", None, maintenance=serve)
