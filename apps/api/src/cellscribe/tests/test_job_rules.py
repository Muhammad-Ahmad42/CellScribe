import asyncio
import gc
from contextlib import AbstractAsyncContextManager, nullcontext
from datetime import UTC, datetime
from typing import cast
from uuid import uuid4

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.jobs import repository, runner
from cellscribe.core.jobs.catalogue import CORE_KINDS, core_registry
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import FALLBACK_LABEL, JobKind, JobRegistry, attempt_limit
from cellscribe.core.jobs.repository import ClaimedJob, Lock
from cellscribe.core.jobs.schedule import SCHEDULE, Entry, chain_jobs, period
from cellscribe.core.problems import ProblemError
from cellscribe.core.queue.cursor import decode_cursor, encode_cursor
from cellscribe.core.releases import Release
from cellscribe.job_kinds import job_registry


async def nothing(context: JobContext) -> None:
    return None


def test_sends_get_three_attempts_and_internal_jobs_five() -> None:
    assert (attempt_limit("send"), attempt_limit("load")) == (3, 5)
    assert JobKind("send", "workspace", nothing, "Send").attempts == 3


def test_the_registry_refuses_bad_or_repeated_kinds_and_filters_by_scope_and_release() -> None:
    registry = JobRegistry()
    registry.register(JobKind("ingest", "workspace", nothing, "Receive a file", steps={"scan": "Scan"}))
    registry.register(JobKind("webhook", "workspace", nothing, "Call a webhook", release=Release.V1))
    registry.register(JobKind("advise", "workspace", nothing, "Advise on energy", release=Release.V2))
    with pytest.raises(ValueError, match="already registered"):
        registry.register(JobKind("ingest", "workspace", nothing, "Again"))
    with pytest.raises(ValueError, match="snake_case"):
        registry.register(JobKind("Bad-Kind", "workspace", nothing, "Bad"))
    with pytest.raises(ValueError, match="timeout"):
        registry.register(JobKind("slow", "workspace", nothing, "Slow", timeout_seconds=7200))
    assert registry.names("workspace", Release.MVP) == ["ingest"]
    assert registry.names("workspace", Release.V1) == ["ingest", "webhook"]
    assert registry.names("workspace") == registry.names("workspace", Release.V1)
    assert registry.names("workspace", Release.V2) == ["advise", "ingest", "webhook"]
    assert (registry.label("ingest"), registry.label("unknown")) == ("Receive a file", FALLBACK_LABEL)
    assert (registry.step_text("ingest", "scan"), registry.step_text("ingest", "other")) == ("Scan", None)


def test_every_scheduled_kind_is_a_registered_platform_kind() -> None:
    core = core_registry()
    event_driven = {"identity_sync", "send_org"}
    assert {entry.kind for entry in SCHEDULE} == set(job_registry().names("platform")) - event_driven
    assert core.names("platform") == sorted(kind.name for kind in CORE_KINDS)
    assert core.names("workspace") == []


def test_periods_give_one_key_per_minute_or_day_after_the_hour() -> None:
    sweep, prune = Entry("job_sweep", "minute"), next(e for e in SCHEDULE if e.kind == "prune")
    morning = datetime(2026, 12, 10, 0, 30, 59, tzinfo=UTC)
    assert period(sweep, morning) == "2026-12-10T00:30"
    assert period(prune, morning) is None
    assert period(prune, morning.replace(hour=23)) == "2026-12-10"
    with pytest.raises(ValueError, match="timezone"):
        period(sweep, datetime(2026, 12, 10))


def test_chain_jobs_cover_each_workspace_organisation_and_the_platform() -> None:
    entry = Entry("audit_verify", "day", fan_out="chains")
    planned = chain_jobs(entry, "2026-12-10", ["w1"], ["o1"])
    assert [job.dedupe_key for job in planned] == [
        "audit_verify:event:w1:2026-12-10",
        "audit_verify:org_event:o1:2026-12-10",
        "audit_verify:platform_event:platform:2026-12-10",
    ]
    assert planned[0].payload == {"chain": "event", "scope": "w1"}


def test_the_cursor_round_trips_and_refuses_anything_else() -> None:
    assert decode_cursor(encode_cursor(1, 1843)) == (1, 1843)
    assert decode_cursor(None) is None
    for bad in ("not base64!", "e30", encode_cursor(3, 1), encode_cursor(0, 0), "eyJyYW5rIjoxfQ"):
        with pytest.raises(ProblemError):
            decode_cursor(bad)


class OfflineContext(JobContext):
    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return nullcontext(cast(AsyncSession, None))


async def lock_gone(session: AsyncSession, lock: Lock) -> bool:
    return False


async def fails_on_cancel(context: JobContext) -> None:
    try:
        await asyncio.sleep(5)
    except asyncio.CancelledError:
        raise ValueError("MARKER-TENANT-TEXT") from None


def test_a_lost_lock_retrieves_the_handler_error_so_asyncio_never_prints_it(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(repository, "heartbeat", lock_gone)
    reported: list[dict[str, object]] = []
    kind = JobKind("probe", "workspace", fails_on_cancel, "Probe")
    timing = runner.Timing(heartbeat_seconds=0.01, grace_seconds=0.01, poll_seconds=0.01)

    async def scenario() -> runner.Outcome:
        asyncio.get_running_loop().set_exception_handler(lambda _, context: reported.append(context))
        job = ClaimedJob(1, "probe", {}, None, uuid4())
        sessions = cast(async_sessionmaker[AsyncSession], None)
        outcome = await runner.run_job(OfflineContext(job, "w", sessions), kind, asyncio.Event(), timing)
        gc.collect()
        await asyncio.sleep(0)
        return outcome

    assert asyncio.run(scenario()).lost
    gc.collect()
    assert reported == []


# Job rules without a database: attempt limits, the registry, the schedule's periods and keys, the cursor.
