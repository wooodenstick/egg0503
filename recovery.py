"""Verify private backups in a disposable cluster without overwriting the source."""

from datetime import datetime, timezone
from pathlib import Path
import os
import subprocess
import tempfile
import psycopg
from run_phase1 import BIN, cluster, audit


def backup(root):
    if not (root / "pg" / "PG_VERSION").is_file():
        raise ValueError("no local database")
    dest = root / "backups"
    dest.mkdir(mode=0o700, exist_ok=True)
    archive = dest / (datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ") + ".dump")
    pending = archive.with_suffix(".pending")

    def transfer(port, password, restore=False):
        tool = "pg_restore" if restore else "pg_dump"
        args = [
            "--no-owner",
            "--no-privileges",
            "--host=127.0.0.1",
            f"--port={port}",
            "--username=egg_admin",
            "--dbname=postgres",
            "--no-password",
        ]
        if restore:
            args += ["--exit-on-error", "--single-transaction", str(pending)]
        else:
            args += ["--schema=egg", "--format=custom", "--file=" + str(pending)]
        subprocess.run(
            [str(BIN / tool), *args],
            check=True,
            env=dict(os.environ, PGPASSWORD=password),
        )
        with psycopg.connect(
            host="127.0.0.1",
            port=port,
            dbname="postgres",
            user="egg_admin",
            password=password,
        ) as db:
            status = audit(db)
            status["counts"] = {
                name: db.execute(f"SELECT count(*) FROM egg.{name}").fetchone()[0]
                for name in (
                    "listing",
                    "actions",
                    "supplement",
                    "daily",
                    "review_day",
                    "session",
                    "issue",
                    "receipt",
                    "review",
                )
            }
            return status

    expected = cluster(root, None, maintenance=transfer)
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        actual = cluster(
            Path(tmp), None, maintenance=lambda port, pw: transfer(port, pw, True)
        )
    if actual != expected:
        raise ValueError("restore verification failed")
    pending.rename(archive)
    return dict(verified_backup=str(archive), **actual)
