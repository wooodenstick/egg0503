"""Run one command against a private, local-only PostgreSQL cluster."""

import os
from pathlib import Path
import secrets
import socket
import subprocess

import psycopg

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
        import market  # Offline fixture tests only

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
