"""Run one command against a private, local-only PostgreSQL cluster."""

import argparse
from datetime import date, datetime, timezone
from getpass import getpass
import os
from pathlib import Path
import secrets
import socket
import subprocess
import warnings
from getpass import GetPassWarning

import psycopg
import market
import history
from urllib.error import HTTPError

BIN = Path(os.getenv("PG_BIN", "C:/Program Files/PostgreSQL/16/bin"))


def cluster(root, work, *, maintenance=None):
    import msvcrt

    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (root / "cluster.lock").open("a+b") as lock:
        lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            raise RuntimeError("cluster busy") from None
        return _cluster(root, work, maintenance)


def _cluster(root, work, maintenance):
    data = root / "pg"
    password = secrets.token_urlsafe(32)

    def command(name, *args):
        subprocess.run(
            [str(BIN / name), "-D", str(data), *args],
            check=True,
            stdout=subprocess.DEVNULL,
        )

    if os.name == "nt":
        # Store the random database password encrypted for this Windows user.
        import ctypes
        from ctypes import wintypes as wt

        class Blob(ctypes.Structure):
            _fields_ = [("size", wt.DWORD), ("data", ctypes.c_void_p)]

        def protect(raw, decrypt=False):
            buf = ctypes.create_string_buffer(raw)
            src = Blob(len(raw), ctypes.addressof(buf))
            out = Blob()
            lib = ctypes.windll.crypt32
            fn = lib.CryptUnprotectData if decrypt else lib.CryptProtectData
            if not fn(ctypes.byref(src), None, None, None, None, 1, ctypes.byref(out)):
                raise ctypes.WinError()
            try:
                return ctypes.string_at(out.data, out.size)
            finally:
                ctypes.windll.kernel32.LocalFree(ctypes.c_void_p(out.data))

    if data.exists():
        password = protect((root / "key").read_bytes(), True).decode()
    else:
        (root / "key").write_bytes(protect(password.encode()))
        pw = root / "init-password"
        try:
            pw.write_text(password, encoding="ascii")
            command(
                "initdb",
                "-U",
                "egg_admin",
                "-A",
                "scram-sha-256",
                "-E",
                "UTF8",
                "--locale=C",
                "--pwfile=" + str(pw),
            )
        finally:
            pw.unlink(missing_ok=True)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    command(
        "pg_ctl",
        "-l",
        str(root / "server.log"),
        "-o",
        f"-p {port} -h 127.0.0.1 -c log_min_error_statement=panic",
        "-w",
        "start",
    )
    try:
        if maintenance:
            return maintenance(port, password)
        with psycopg.connect(
            host="127.0.0.1",
            port=port,
            dbname="postgres",
            user="egg_admin",
            password=password,
        ) as db:
            market.schema(db)
            db.execute("SET LOCAL ROLE egg_importer")
            return work(db)
    finally:
        # Ctrl+C can already have shut down the child cluster on Windows.
        if (data / "postmaster.pid").exists():
            try:
                command("pg_ctl", "-w", "stop", "-m", "fast")
            except subprocess.CalledProcessError:
                if (data / "postmaster.pid").exists():
                    raise


def main():
    p = argparse.ArgumentParser()
    p.add_argument(
        "mode",
        choices=[
            "reference",
            "master",
            "daily",
            "summary",
            "history",
            "replay",
            "audit",
            "universe",
            "backup",
        ],
    )
    p.add_argument("--exchange", choices=["NSE", "BSE"])
    p.add_argument("--key", action="append")
    p.add_argument("--day", type=date.fromisoformat)
    p.add_argument("--start", type=date.fromisoformat)
    p.add_argument("--profile", action="store_true")
    p.add_argument("--research", action="store_true")
    p.add_argument("--review", type=int)
    p.add_argument("--cutoff", type=datetime.fromisoformat)
    args = p.parse_args()
    if args.mode == "backup":
        from recovery import backup

        print(backup(Path.home() / ".golden-egg" / "phase1"))
        return
    if args.mode == "replay" and not args.review:
        p.error("supply --review")
    if args.mode == "history" and (not args.day or not args.start or not args.key):
        p.error("supply --start, --day and one or more --key values")
    if args.mode in ("master", "daily", "history", "universe"):
        if not args.exchange:
            p.error("supply --exchange NSE or BSE")
        if args.mode == "daily" and not args.day:
            args.day = date.fromisoformat(
                input("Completed session (YYYY-MM-DD): ").strip()
            )
        if (
            input(
                "Active Upstox account and private use under current API terms? [yes/no] "
            )
            != "yes"
        ):
            return

    def work(db):
        if args.mode == "audit":
            return audit(db)
        if args.mode == "replay":
            bars, flags = history.replay(
                db, args.review, args.cutoff or datetime.now(timezone.utc)
            )
            return dict(
                staged_sessions=len(bars), first=min(bars), last=max(bars), flags=flags
            )
        if args.mode == "summary":
            return db.execute("""SELECT provider,exchange,count(*),count(distinct isin)
                FROM egg.listing JOIN egg.receipt ON receipt=id WHERE id IN
                (SELECT max(id) FROM egg.receipt GROUP BY provider,scope)
                GROUP BY provider,exchange""").fetchall()
        if args.mode == "reference":
            return market.master(db)
        result = market.master(db, args.exchange)
        if args.mode == "master":
            return result
        if args.mode == "universe":
            return (
                db.execute(
                    """SELECT kind,count(*),count(DISTINCT isin)
                FROM egg.listing WHERE receipt=%s GROUP BY kind ORDER BY kind""",
                    (result[0],),
                ).fetchall(),
                dict(excluded_rows=result[2]),
            )
        if not args.key:
            symbol = input("Exact exchange trading symbol: ").strip()
            matches = db.execute(
                """SELECT provider_key FROM egg.listing
                WHERE receipt=%s AND upper(symbol)=upper(%s)""",
                (result[0], symbol),
            ).fetchall()
            if len(matches) != 1:
                raise ValueError("ambiguous or missing symbol")
            args.key = [matches[0][0]]
        print("Selected provider key:", args.key)
        warnings.simplefilter("error", GetPassWarning)
        token = getpass("Upstox Analytics Token (hidden, session only) ").strip()
        first = args.start if args.mode == "history" else args.day
        reviews = history.ingest(
            db, result[0], args.key, first, args.day, token, with_profile=args.profile
        )
        if args.research:
            import research_inputs

            for review in reviews:
                research_inputs.capture(db, review, token)
        return "staged only", reviews

    print(cluster(Path.home() / ".golden-egg" / "phase1", work))


def audit(db):
    import hashlib

    count = 0
    with db.cursor(name="integrity") as cursor:
        cursor.itersize = 1
        cursor.execute("SELECT id,payload,digest FROM egg.receipt")
        for rid, payload, digest in cursor:
            if hashlib.sha256(payload).hexdigest() != digest:
                raise ValueError("source integrity failure")
            count += 1
    reviews, missing = db.execute("""SELECT count(DISTINCT review),
           count(*) FILTER(WHERE state='unknown' OR (state!='closed' AND NOT present))
           FROM egg.review_day""").fetchone()
    return dict(
        verified_payloads=count,
        reviews=reviews,
        incomplete_days=missing,
        excluded_rows=db.execute("SELECT count(*) FROM egg.issue").fetchone()[0],
    )


if __name__ == "__main__":
    try:
        main()
    except HTTPError as exc:
        reason = {401: "token rejected", 403: "access denied", 429: "rate limited"}.get(
            exc.code, "provider request failed"
        )
        raise SystemExit(f"Import stopped (HTTP {exc.code}, {reason}).")
    except ValueError as exc:
        message = (
            str(exc)
            if type(exc) is ValueError
            and str(exc)
            in {
                "unknown listing",
                "ambiguous or missing symbol",
                "session incomplete",
                "closed, unknown or multi-session day",
                "missing or duplicate candle",
                "missing token",
                "invalid OHLCV",
                "no valid listings",
                "incomplete coverage",
                "review unavailable at cutoff",
                "source integrity failure",
                "invalid window or duplicate keys",
                "conflicting calendar",
                "multiple sessions",
                "unexpected candle",
                "duplicate candle",
                "timestamp after close",
            }
            else "invalid input or provider data"
        )
        raise SystemExit(f"Import stopped ({message}).")
    except Exception as exc:
        raise SystemExit(
            f"Import failed ({type(exc).__name__}). No successful run reported."
        )
