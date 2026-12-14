import asyncio
import logging
from collections.abc import Mapping
from typing import cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.progress import job_progress
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobSubject, PayloadIds
from cellscribe.integrations.storage.interface import ObjectMissingError, Storage
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.intake.service import file_by_id, record_last_test
from cellscribe.modules.normalisation import map_repository
from cellscribe.modules.normalisation import source_test_repository as repository
from cellscribe.modules.normalisation.check import check_file
from cellscribe.modules.normalisation.file_columns import media_type_of
from cellscribe.modules.normalisation.object_copy import ObjectTooLargeError, stored_copy
from cellscribe.modules.normalisation.packs import header_key
from cellscribe.modules.normalisation.reading import ReadingError, file_headers
from cellscribe.modules.normalisation.settings_common import audit
from cellscribe.modules.normalisation.source_test import as_source_test
from cellscribe.modules.normalisation.source_test_repository import Finished, SourceTestRow
from cellscribe.modules.normalisation.staging import (
    STORED_REJECTS,
    CheckOutcome,
    ColumnAssignment,
    ColumnMap,
    Reject,
    TargetKind,
)

logger = logging.getLogger("cellscribe.normalisation")
STORAGE_SERVICE = "storage"
STEPS = {
    "checking_file": "Checking the file",
    "checking_columns": "Checking columns",
    "reading_rows": "Reading rows",
}


class BadTestPayloadError(ValueError):
    pass


def _storage(context: JobContext) -> Storage:
    found = context.service(STORAGE_SERVICE)
    if not isinstance(found, Storage):
        raise LookupError(STORAGE_SERVICE)
    return found


def _payload(context: JobContext) -> UUID:
    try:
        return UUID(str(context.payload.get("test_id")))
    except ValueError as error:
        raise BadTestPayloadError from error


def effective_map(row: SourceTestRow, saved: ColumnMap | None) -> ColumnMap | None:
    if row.draft_columns is None:
        return saved
    columns = tuple(
        ColumnAssignment(
            str(each["header"]), cast(TargetKind | None, each["kind"]), cast(int | None, each["slot"])
        )
        for each in row.draft_columns
    )
    return ColumnMap(saved.version if saved else 0, saved.vendor_pack if saved else None, columns)


def _failed(reason: str) -> tuple[Finished, tuple[Reject, ...]]:
    return Finished("failed", None, None, None, None, None, None, None, reason), ()


def _finished(found: int, outcome: CheckOutcome) -> tuple[Finished, tuple[Reject, ...]]:
    if outcome.reason is not None:
        return Finished("failed", found, None, None, None, None, None, None, outcome.reason), ()
    problems = outcome.rows_rejected > 0 or outcome.columns_unmapped > 0
    done = Finished(
        "problems" if problems else "passed",
        found,
        max(found - outcome.columns_unmapped, 0),
        outcome.rows_read,
        outcome.rows_rejected,
        outcome.cells,
        outcome.first_day,
        outcome.last_day,
        None,
    )
    return done, outcome.rejects[:STORED_REJECTS]


async def _read(
    context: JobContext, key: StorageKey, column_map: ColumnMap
) -> tuple[Finished, tuple[Reject, ...]]:
    async with stored_copy(_storage(context), key) as path:
        media_type = await media_type_of(path)
        if media_type is None:
            return _failed("file_unreadable")
        await context.set_step("checking_columns")
        headers = await asyncio.to_thread(file_headers, path, media_type)
        found = len({header_key(each) for each in headers if each})
        await context.set_step("reading_rows")
        return _finished(found, await check_file(context.transaction, path, media_type, column_map))


async def _run(
    context: JobContext, key: str | None, column_map: ColumnMap | None
) -> tuple[Finished, tuple[Reject, ...]]:
    if column_map is None:
        return _failed("no_cell_column")
    if key is None or StorageKey(key).workspace_id != context.workspace_id:
        return _failed("file_unreadable")
    try:
        return await _read(context, StorageKey(key), column_map)
    except (ObjectMissingError, ObjectTooLargeError, ReadingError, OSError, UnicodeError):
        return _failed("file_unreadable")


async def _settle(
    context: JobContext, row: SourceTestRow, done: Finished, rejects: tuple[Reject, ...]
) -> None:
    async with context.transaction() as session:
        if not await repository.finish_test(session, row.id, done):
            return
        await repository.add_rejects(session, row.id, rejects)
        fresh = await repository.read_test(session, row.id, None)
        if fresh is None:
            raise LookupError("the test row is missing")
        if not row.draft:
            await record_last_test(session, row.source_id, as_source_test(fresh).model_dump_json())
        detail = {
            "test_id": str(row.id),
            "draft": row.draft,
            "state": done.state,
            "started_by": str(row.created_by),
        }
        await job_progress(session, context.id)
        await audit(session, "source.tested", f"intake.source:{row.source_id}", detail)


async def source_test(context: JobContext) -> None:
    test_id = _payload(context)
    async with context.transaction() as session:
        row = await repository.read_test(session, test_id, None)
        if row is None or row.state != "running":
            return
        saved = await map_repository.current_map(session, row.source_id)
        found = None if row.file_id is None else await file_by_id(session, row.file_id)
    done, rejects = await _run(
        context, None if found is None else found.object_key, effective_map(row, saved)
    )
    await _settle(context, row, done, rejects)


async def subjects_of_tests(session: AsyncSession, payloads: PayloadIds) -> Mapping[int, JobSubject]:
    wanted = {job: ids["test_id"] for job, ids in payloads.items() if "test_id" in ids}
    names = await repository.names_of_tests(session, sorted(set(wanted.values())))
    return {job: JobSubject(file_name=names[test]) for job, test in wanted.items() if test in names}


# The source_test job: copies the last file, reads it with the saved or draft map and settles the test.
