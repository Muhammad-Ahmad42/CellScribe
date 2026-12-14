import logging
import secrets
from datetime import date
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.intake import repository
from cellscribe.modules.intake.jobs import BadPayloadError
from cellscribe.modules.intake.load_reads import FileExpectation, file_expectations
from cellscribe.modules.intake.loads import FileOutcome, audit_file_settled, settle_file
from cellscribe.modules.intake.service import OPEN_STATES, file_subjects

logger = logging.getLogger("cellscribe.intake")

NOTIFY = "notify"
ANALYSE = "analyse"
REPORT_CHECK = "expected_report_check"
FILE_SETTLE = "file_settle"
FILE_SWEEP = "file_sweep"
SWEEP_STEPS = {"late_files": "Checking for late files", "stalled_files": "Settling stalled files"}
SWEEP_CALLS = {
    "late_files": text("SELECT intake.due_report_checks()"),
    "stalled_files": text("SELECT intake.stalled_files()"),
}


def _text(context: JobContext, name: str) -> str:
    found = context.payload.get(name)
    if not isinstance(found, str | int):
        raise BadPayloadError
    return str(found)


def _day_and_source(context: JobContext) -> tuple[UUID, date]:
    try:
        return UUID(_text(context, "source_id")), date.fromisoformat(_text(context, "day"))
    except ValueError as error:
        raise BadPayloadError from error


def is_missing(found: FileExpectation) -> bool:
    if found.paused or found.usual_arrival is None:
        return False
    return found.files_received < max(found.expected_daily or 0, 1)


async def expected_report_check(context: JobContext) -> None:
    source_id, day = _day_and_source(context)
    async with context.transaction() as session:
        found = [item for item in await file_expectations(session, day) if item.source_id == source_id]
        if not found or not is_missing(found[0]):
            return
        payload = {"source_id": str(source_id), "day": day.isoformat(), "event": "report_late"}
        key = f"notify:report_late:{source_id}:{day.isoformat()}"
        await repository.enqueue(session, NOTIFY, payload, key)
        detail = {"day": day.isoformat()}
        await repository.audit_target(session, "source.report_late", f"intake.source:{source_id}", detail)


async def _hand_on_failed(session: AsyncSession, load_id: UUID) -> None:
    await repository.enqueue(session, ANALYSE, {"load_id": str(load_id)}, f"{ANALYSE}:{load_id}")
    payload = {"load_id": str(load_id), "event": "parse_failed"}
    await repository.enqueue(session, NOTIFY, payload, f"notify:parse_failed:{load_id}")


async def file_settle(context: JobContext) -> None:
    try:
        file_id, job_id = UUID(_text(context, "file_id")), int(_text(context, "job_id"))
    except ValueError as error:
        raise BadPayloadError from error
    async with context.transaction() as session:
        row = await repository.file_by_id(session, file_id)
        if row is None or row.state not in OPEN_STATES or row.job_id not in (None, job_id):
            logger.info("job %s found file %s already settled, missing or moved on", context.id, file_id)
            return
        trace = secrets.token_hex(16)
        done = await settle_file(
            session, file_id, FileOutcome("failed", code="attempts_exhausted", trace_id=trace)
        )
        if done is None:
            return
        if done.load_id is not None:
            await _hand_on_failed(session, done.load_id)
        await audit_file_settled(session, file_id, "failed")
    logger.warning("file %s of job %s ran out of attempts, trace %s", file_id, job_id, trace)


async def file_sweep(context: JobContext) -> None:
    for step, call in SWEEP_CALLS.items():
        await context.set_step(step)
        async with context.transaction() as session:
            made = await session.scalar(call)
        logger.info("the file sweep's %s step made %s jobs", step, made)


KINDS: tuple[JobKind, ...] = (
    JobKind(REPORT_CHECK, "workspace", expected_report_check, "Check for a late report"),
    JobKind(FILE_SETTLE, "workspace", file_settle, "Settle a stalled file", subjects=file_subjects),
    JobKind(
        FILE_SWEEP,
        "platform",
        file_sweep,
        "Look for late and stalled files",
        timeout_seconds=120,
        steps=SWEEP_STEPS,
    ),
)


# Intake's late-report check, the stalled-file settle and the minute sweep that enqueues both.
