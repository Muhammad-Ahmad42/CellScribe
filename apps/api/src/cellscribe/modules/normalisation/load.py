import asyncio
import logging
import secrets
from pathlib import Path
from uuid import UUID

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.jobs.context import JobContext, JobDeferredError, JobLockLostError
from cellscribe.modules.intake.service import LoadStart, begin_load, file_progress, must_wait
from cellscribe.modules.normalisation import health_repository, repository
from cellscribe.modules.normalisation.check import Inspected, inspect_file
from cellscribe.modules.normalisation.facts import layout_of
from cellscribe.modules.normalisation.failures import Failure, settle_failed
from cellscribe.modules.normalisation.finish import AlreadySettledError, finish_load
from cellscribe.modules.normalisation.map_repository import current_map, first_map
from cellscribe.modules.normalisation.objects import BadPayloadError, downloaded
from cellscribe.modules.normalisation.reading import ReadingError, file_headers
from cellscribe.modules.normalisation.staging import ColumnMap
from cellscribe.modules.normalisation.write import Plan, prepare_cells, stamp_days, write_facts

logger = logging.getLogger("cellscribe.normalisation")
LOAD = "load"
WAIT_SECONDS = 900


def payload_ids(context: JobContext) -> tuple[UUID, UUID | None]:
    try:
        raw = context.payload.get("load_id")
        return UUID(str(context.payload.get("file_id"))), None if raw is None else UUID(str(raw))
    except ValueError as error:
        raise BadPayloadError from error


async def enter_step(context: JobContext, start: LoadStart, step: str) -> None:
    await context.set_step(step)
    async with context.transaction() as session:
        await file_progress(session, start.file_id)
        await append_event(session, OutboxEvent(EventType.JOB_PROGRESS, "load", str(start.load_id)))


async def resolve_map(context: JobContext, start: LoadStart, path: Path) -> ColumnMap | None:
    async with context.transaction() as session:
        found = await current_map(session, start.source_id)
    if found is not None:
        return found
    headers = await asyncio.to_thread(file_headers, path, start.media_type or "")
    async with context.transaction() as session:
        return await first_map(session, start.source_id, headers)


async def fail(context: JobContext, start: LoadStart, failure: Failure) -> None:
    try:
        async with context.transaction() as session:
            await settle_failed(session, start, failure)
    except AlreadySettledError:
        return


async def fail_after_error(context: JobContext, start: LoadStart, error: Exception) -> None:
    trace = secrets.token_hex(16)
    logger.warning(
        "load %s of file %s failed: %s, trace %s", start.load_id, start.file_id, type(error).__name__, trace
    )
    try:
        await fail(context, start, Failure("attempts_exhausted", trace=trace))
    except Exception as settle_error:
        raise error from settle_error


async def write_phase(
    context: JobContext, start: LoadStart, inspected: Inspected, column_map: ColumnMap
) -> None:
    staged = inspected.staged
    if staged is None:
        return
    try:
        async with context.transaction() as session:
            await repository.lock_workspace(session)
            if await begin_load(session, start.file_id, start.load_id) is None:
                return
            plan = Plan(
                start,
                staged,
                column_map,
                layout_of(staged, await health_repository.availability_alarms(session)),
            )
            ids = await prepare_cells(session, plan)
            stamps = await stamp_days(session, staged.days)
            tally = await write_facts(session, plan, ids, stamps)
            await enter_step(context, start, "scoring_health")
            await finish_load(session, plan, tally, stamps)
    except AlreadySettledError:
        return
    except (JobLockLostError, JobDeferredError):
        raise
    except Exception as error:
        await fail_after_error(context, start, error)


def verdict(inspected: Inspected) -> str | None:
    if inspected.staged is None or inspected.reason is not None or inspected.staged.rows_read == 0:
        return "format_not_recognised"
    return "rows_rejected" if inspected.rows_rejected else None


async def process(context: JobContext, start: LoadStart) -> None:
    await enter_step(context, start, "mapping_columns")
    async with downloaded(context, start.object_key) as path:
        try:
            column_map = await resolve_map(context, start, path)
            if column_map is None:
                return await fail(context, start, Failure("format_not_recognised"))
            await enter_step(context, start, "loading_rows")
            inspected = await inspect_file(context.transaction, path, start.media_type or "", column_map)
        except ReadingError:
            return await fail(context, start, Failure("format_not_recognised"))
    code = verdict(inspected)
    if code is not None:
        return await fail(context, start, Failure(code, inspected, column_map))
    await write_phase(context, start, inspected, column_map)


async def run_load(context: JobContext) -> None:
    file_id, load_id = payload_ids(context)
    async with context.transaction() as session:
        if await must_wait(session, file_id):
            raise JobDeferredError(WAIT_SECONDS)
        start = await begin_load(session, file_id, load_id)
    if start is None:
        return
    await process(context, start)


# The load job: wait its turn, read and check the file outside a transaction, then write all or nothing.
