from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.context import JobContext, JobDeferredError
from cellscribe.modules.analysis import catalogue
from cellscribe.modules.analysis.engine.constants import DEFER_LIMIT_SECONDS, DEFER_SECONDS
from cellscribe.modules.analysis.pipeline import intake_reads
from cellscribe.modules.analysis.pipeline.create import NewRun, create_queued
from cellscribe.modules.analysis.schemas import STEP_KEYS, RunScope, Trigger
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store import steps
from cellscribe.modules.analysis.store.audit import audit_run
from cellscribe.modules.analysis.texts import file_unreadable_text
from cellscribe.modules.intake import service as intake

FAILED = frozenset({"failed", "infected"})


def days_of(first: date, last: date) -> list[date]:
    return [first + timedelta(days=each) for each in range((last - first).days + 1)]


def trigger_of(origin: intake.LoadOrigin) -> Trigger:
    if origin.uploaded_by is not None:
        return "manual"
    return "email" if origin.source_kind == "mailbox" else "schedule"


async def failed_run(
    session: AsyncSession, day: date, load_id: UUID, scope: RunScope, file: tuple[str, int | None]
) -> None:
    run_id = uuid7()
    versions = {"rules": await catalogue.rule_set_version(session)}
    await store.insert_run(
        session,
        {
            "id": run_id,
            "kind": "daily",
            "scope_kind": "day",
            "day": day,
            "scope": scope.to_json(),
            "versions": versions,
            "state": "failed",
            "failed_step": "read_files",
            "started_by": None,
            "cell_count": 0,
        },
    )
    await steps.init_steps(session, run_id)
    failure = {
        "code": "file_unreadable",
        "text": file_unreadable_text(file[0]),
        "file_name": file[0],
        "load_id": str(load_id),
        "rows_rejected": file[1],
        "attempts": None,
        "trace_id": None,
    }
    await steps.fail_step(session, run_id, "read_files", failure)
    await steps.mark_steps(session, run_id, STEP_KEYS[1:], "not_run")
    await store.add_loads(session, run_id, [load_id])
    await audit_run(session, "run.failed", run_id, {"code": "file_unreadable", "day": day.isoformat()})


async def _too_old(session: AsyncSession, load_id: UUID, first: date, last: date) -> bool:
    spans = await intake.loads_for_days(session, first, last)
    limit = datetime.now(UTC) - timedelta(seconds=DEFER_LIMIT_SECONDS)
    return any(each.load_id == load_id and each.finished_at and each.finished_at < limit for each in spans)


async def _day_run(
    session: AsyncSession, day: date, load_id: UUID, scope: RunScope, started_by: UUID | None
) -> None:
    if await store.queued_whole_day_run(session, day) is not None:
        return
    if await store.whole_day_run_that_read(session, day, load_id) is not None:
        return
    made = await create_queued(session, NewRun(day, scope, started_by, "daily"))
    await audit_run(session, "run.started", made.run_id, {"day": day.isoformat(), "kind": "daily"})


async def hand_over(context: JobContext, load_id: UUID) -> None:
    async with context.transaction() as session:
        origin = await intake.load_origin(session, load_id)
        file = None if origin is None else await intake.file_by_id(session, origin.file_id)
        if origin is None or file is None or file.first_day is None or file.last_day is None:
            return
        failed = file.state in FAILED
        busy = not failed and await intake_reads.checking_elsewhere(session, load_id)
        if busy and not await _too_old(session, load_id, file.first_day, file.last_day):
            raise JobDeferredError(DEFER_SECONDS)
        scope = RunScope(trigger=trigger_of(origin))
        for day in days_of(file.first_day, file.last_day):
            await store.lock_day(session, day)
            if failed:
                await failed_run(session, day, load_id, scope, (file.name, file.rows_rejected))
            else:
                await _day_run(session, day, load_id, scope, origin.uploaded_by)


# The hand-over: one whole-day run per day a load covers, a failed run for an unreadable file, or a wait.
