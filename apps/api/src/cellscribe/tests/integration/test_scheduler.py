import asyncio
import logging
from collections.abc import Callable
from datetime import UTC, datetime

import psycopg
import pytest
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine
from sqlalchemy.pool import NullPool

from cellscribe.core.jobs.scheduler import LOCK_KEY, Pace, Scheduler
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace

pytestmark = pytest.mark.integration

QUICK = Pace(tick_seconds=0.2, wait_seconds=0.2)
DAILY = {"partition_upkeep", "prune", "purge", "audit_verify", "audit_digest"}


def _engine(database: Database) -> AsyncEngine:
    return create_async_engine(database.url("cs_scheduler"), poolclass=NullPool)


def _at(moment: datetime) -> Callable[[], datetime]:
    return lambda: moment


def _jobs(database: Database, day: str) -> list[tuple[str, str]]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT kind, dedupe_key FROM core.job WHERE workspace_id IS NULL AND dedupe_key LIKE %s "
            "ORDER BY id",
            (f"platform:%{day}%",),
        ).fetchall()
    return [(str(kind), str(key)) for kind, key in rows]


async def _tick(database: Database, moment: datetime, times: int = 1) -> None:
    engine = _engine(database)
    try:
        scheduler = Scheduler(engine, QUICK, _at(moment))
        for _ in range(times):
            await scheduler.tick()
    finally:
        await engine.dispose()


def test_of_two_schedulers_only_one_ticks(database: Database) -> None:
    async def scenario() -> list[int]:
        engines = [_engine(database), _engine(database)]
        schedulers = [Scheduler(engine, QUICK) for engine in engines]
        stopping = asyncio.Event()
        asyncio.get_running_loop().call_later(1.5, stopping.set)
        try:
            await asyncio.gather(*(scheduler.run(stopping) for scheduler in schedulers))
        finally:
            for engine in engines:
                await engine.dispose()
        return sorted(scheduler.ticks for scheduler in schedulers)

    idle, busy = asyncio.run(scenario())
    assert idle == 0
    assert busy >= 2


def _run_briefly(database: Database) -> int:
    async def scenario() -> int:
        engine = _engine(database)
        scheduler = Scheduler(engine, QUICK)
        stopping = asyncio.Event()
        asyncio.get_running_loop().call_later(0.6, stopping.set)
        try:
            await scheduler.run(stopping)
        finally:
            await engine.dispose()
        return scheduler.ticks

    return asyncio.run(scenario())


def test_a_lock_held_by_another_login_is_logged_as_an_error(
    database: Database, caplog: pytest.LogCaptureFixture
) -> None:
    url = database.url("cs_app")
    with psycopg.connect(
        host=url.host, port=url.port, user=url.username, password=url.password, dbname=url.database
    ) as squatter:
        squatter.autocommit = True
        squatter.execute("SELECT pg_advisory_lock(%s)", (LOCK_KEY,))
        pid = squatter.info.backend_pid
        caplog.set_level(logging.INFO, logger="cellscribe")
        assert _run_briefly(database) == 0
    errors = [r.getMessage() for r in caplog.records if r.levelno == logging.ERROR]
    assert errors
    assert all(f"login cs_app (pid {pid})" in message for message in errors)


def test_a_repeated_tick_enqueues_nothing_and_fans_out_per_chain(database: Database) -> None:
    workspace = new_workspace(database)
    moment = datetime(2031, 1, 15, 4, 0, tzinfo=UTC)
    asyncio.run(_tick(database, moment, times=2))
    first = _jobs(database, "2031-01-15")
    asyncio.run(_tick(database, moment))
    assert _jobs(database, "2031-01-15") == first
    kinds = {"job_sweep", "file_sweep", "approval_expiry", "schedule_scan", *DAILY}
    assert {kind for kind, _ in first} == kinds
    keys = {key for _, key in first}
    assert f"platform:audit_verify:event:{workspace}:2031-01-15" in keys
    assert "platform:audit_verify:platform_event:platform:2031-01-15" in keys
    assert "platform:job_sweep:2031-01-15T04:00" in keys
    assert "platform:file_sweep:2031-01-15T04:00" in keys
    assert len([key for key in keys if key.startswith("platform:prune:")]) == 1


def test_before_the_daily_hours_only_the_sweep_is_due(database: Database) -> None:
    asyncio.run(_tick(database, datetime(2031, 2, 3, 0, 1, tzinfo=UTC)))
    assert {kind for kind, _ in _jobs(database, "2031-02-03")} == {
        "job_sweep",
        "file_sweep",
        "approval_expiry",
        "schedule_scan",
    }


# The scheduler: one lock holder ticks, a repeated tick writes nothing, daily kinds wait for their hour.
