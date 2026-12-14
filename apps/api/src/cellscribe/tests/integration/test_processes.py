import os
import secrets
import signal
import subprocess
import sys
import time
from pathlib import Path

import pytest

from cellscribe.tests.integration.harness import API_ROOT, DATABASE, Database

pytestmark = pytest.mark.integration

RUN_SECONDS = 6


def _environment(database: Database, root: Path) -> dict[str, str]:
    return {
        "PATH": os.environ.get("PATH", ""),
        "HOME": os.environ.get("HOME", ""),
        "PYTHONPATH": str(API_ROOT / "src"),
        "CELLSCRIBE_DATABASE_HOST": database.host,
        "CELLSCRIBE_DATABASE_PORT": str(database.port),
        "CELLSCRIBE_DATABASE_NAME": DATABASE,
        "CELLSCRIBE_DATABASE_APP_PASSWORD": database.passwords["cs_app"],
        "CELLSCRIBE_DATABASE_SCHEDULER_PASSWORD": database.passwords["cs_scheduler"],
        "CELLSCRIBE_STORAGE_DRIVER": "local",
        "CELLSCRIBE_STORAGE_ROOT": str(root),
        "CELLSCRIBE_STORAGE_SIGNING_KEY": secrets.token_hex(32),
        "CELLSCRIBE_SCANNER_HOST": "127.0.0.1",
        "CELLSCRIBE_SCANNER_PORT": "3310",
        "CELLSCRIBE_SCANNER_TIMEOUT_SECONDS": "30",
    }


def _start(module: str, environment: dict[str, str]) -> subprocess.Popen[str]:
    return subprocess.Popen(  # noqa: S603
        [sys.executable, "-m", module],
        cwd=API_ROOT,
        env=environment,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )


def test_the_worker_and_scheduler_start_tick_and_stop_cleanly(database: Database, tmp_path: Path) -> None:
    environment = _environment(database, tmp_path)
    processes = {name: _start(f"cellscribe.{name}", environment) for name in ("scheduler", "worker")}
    time.sleep(RUN_SECONDS)
    for process in processes.values():
        process.send_signal(signal.SIGTERM)
    logs = {name: process.communicate(timeout=30) for name, process in processes.items()}
    assert {name: process.returncode for name, process in processes.items()} == {"scheduler": 0, "worker": 0}
    scheduler_log, worker_log = logs["scheduler"][1], logs["worker"][1]
    assert "scheduler holds the lock" in scheduler_log
    assert "scheduler stopped" in scheduler_log
    assert "started for platform kinds" in worker_log
    assert worker_log.count("stopped") == 2
    with database.admin() as admin:
        swept = admin.execute(
            "SELECT count(*) FROM core.job WHERE kind = 'job_sweep' AND done_at > now() - interval '1 minute'"
        ).fetchone()
    assert swept is not None
    assert swept != (0,)


# Starts the scheduler and the worker as processes, lets them tick, then stops both with SIGTERM.
