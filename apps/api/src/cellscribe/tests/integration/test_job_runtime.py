import asyncio
import logging
from datetime import timedelta
from uuid import UUID, uuid4

import pytest

from cellscribe.core.jobs import repository
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.repository import Lock
from cellscribe.core.jobs.runner import run_job
from cellscribe.core.tenancy import current_workspace, open_transaction
from cellscribe.tests.integration.calls import As, run
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import (
    FAST,
    change_job,
    enqueue,
    job_row,
    kind_name,
    new_workspace,
    registry_with,
    work_once,
)

pytestmark = pytest.mark.integration

TENANT_TEXT = "Customer Acme cell 4471 dropped"


async def _fails(context: JobContext) -> None:
    raise RuntimeError(TENANT_TEXT)


async def _sleeps(context: JobContext) -> None:
    await asyncio.sleep(5)


def test_a_handler_runs_under_its_jobs_workspace_and_names_its_step(database: Database) -> None:
    seen: list[UUID | None] = []

    async def handler(context: JobContext) -> None:
        await context.set_step("read_files")
        async with context.transaction() as session:
            seen.append(await current_workspace(session))

    workspace, kind = new_workspace(database), kind_name()
    job = enqueue(database, workspace, kind)
    assert asyncio.run(work_once(database, registry_with(kind, handler)))
    assert seen == [workspace]
    assert job_row(database, job)[2:4] == (True, False)
    with database.admin() as admin:
        assert admin.execute("SELECT step FROM core.job WHERE id = %s", (job,)).fetchone() == ("read_files",)


def _wait(database: Database, job: int) -> timedelta:
    found = job_row(database, job)[1]
    assert isinstance(found, timedelta)
    return found


def test_failures_back_off_1_5_30_minutes_then_dead_letter_without_the_error_text(
    database: Database, caplog: pytest.LogCaptureFixture
) -> None:
    workspace, kind = new_workspace(database), kind_name()
    job, registry = enqueue(database, workspace, kind), registry_with(kind, _fails)
    caplog.set_level(logging.INFO, logger="cellscribe")
    expected = [60, 300, 1800, 1800]
    for attempt, seconds in enumerate(expected, start=1):
        assert asyncio.run(work_once(database, registry))
        attempts, _, done, failed, error, _ = job_row(database, job)
        assert (attempts, done, failed) == (attempt, False, False)
        assert seconds * 0.89 <= _wait(database, job).total_seconds() <= seconds * 1.11
        assert isinstance(error, str)
        assert error.startswith("step_error trace=")
        assert "Acme" not in error
        change_job(database, job, "due")
    assert asyncio.run(work_once(database, registry))
    assert job_row(database, job)[0:4:2] == (5, False)
    assert job_row(database, job)[3] is True
    assert TENANT_TEXT not in caplog.text
    assert "RuntimeError" in caplog.text


def test_a_repeated_dedupe_key_writes_nothing(database: Database) -> None:
    workspace, kind = new_workspace(database), kind_name()
    first = enqueue(database, workspace, kind, "load:abc:2026-12-10T10")
    assert enqueue(database, workspace, kind, "load:abc:2026-12-10T10") == first
    with database.admin() as admin:
        count = admin.execute("SELECT count(*) FROM core.job WHERE kind = %s", (kind,)).fetchone()
    assert count == (1,)


def test_a_dead_workers_job_is_released_by_the_sweep_after_90_seconds(database: Database) -> None:
    async def succeeds(context: JobContext) -> None:
        return None

    workspace, kind = new_workspace(database), kind_name()
    job = enqueue(database, workspace, kind)
    claimed = run(database, "SELECT id FROM core.claim_job(ARRAY[:k], 'dead-worker')", {"k": kind})
    assert claimed == [(job,)]
    registry = registry_with(kind, succeeds)
    assert not asyncio.run(work_once(database, registry))
    change_job(database, job, "stale")
    assert run(database, "SELECT core.sweep_jobs()", who=As(login="cs_scheduler")) == [(0,)]
    assert job_row(database, job)[5] is None
    assert asyncio.run(work_once(database, registry))
    assert job_row(database, job)[0:3:2] == (2, True)


def test_a_wrong_lock_token_is_refused(database: Database) -> None:
    async def scenario(job: int, kind: str) -> tuple[bool, bool, bool]:
        async with sessions(database) as pool:
            async with open_transaction(pool, workspace_id=None, user_id=None) as session:
                claimed = await repository.claim(session, [kind], "w1")
            assert claimed is not None
            wrong = Lock(job, "w1", uuid4())
            async with open_transaction(pool, workspace_id=None, user_id=None) as session:
                beat = await repository.heartbeat(session, wrong)
                finished = await repository.finish(session, wrong, ok=True, error=None)
                other = await repository.finish(
                    session, Lock(job, "w2", claimed.lock_token), ok=True, error=None
                )
            return beat, finished, other

    workspace, kind = new_workspace(database), kind_name()
    job = enqueue(database, workspace, kind)
    assert asyncio.run(scenario(job, kind)) == (False, False, False)
    assert job_row(database, job)[2] is False


def test_a_slow_handler_times_out(database: Database) -> None:
    workspace, kind = new_workspace(database), kind_name()
    job = enqueue(database, workspace, kind)
    assert asyncio.run(work_once(database, registry_with(kind, _sleeps, timeout=1)))
    error = job_row(database, job)[4]
    assert isinstance(error, str)
    assert error.startswith("timed_out trace=")


def test_a_graceful_stop_releases_the_job_with_its_attempt_back(database: Database) -> None:
    async def scenario(kind: str) -> object:
        registry = registry_with(kind, _sleeps)
        async with sessions(database) as pool:
            async with open_transaction(pool, workspace_id=None, user_id=None) as session:
                claimed = await repository.claim(session, [kind], "stopping")
            assert claimed is not None
            stopping = asyncio.Event()
            asyncio.get_running_loop().call_later(0.1, stopping.set)
            context = JobContext(claimed, "stopping", pool)
            found = registry.get(kind)
            assert found is not None
            outcome = await run_job(context, found, stopping, FAST)
            async with context.transaction() as session:
                await repository.release(session, context.lock)
            return outcome.released

    workspace, kind = new_workspace(database), kind_name()
    job = enqueue(database, workspace, kind)
    assert asyncio.run(scenario(kind)) is True
    attempts, _, done, failed, _, locked_by = job_row(database, job)
    assert (attempts, done, failed, locked_by) == (0, False, False, None)


# The job runtime: workspace context, backoff and dead-letter, dedupe, the sweep, lock tokens, timeouts, stop.
