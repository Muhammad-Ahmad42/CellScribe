import asyncio
import logging
from collections.abc import Mapping
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.progress import job_progress
from cellscribe.core.jobs.context import JobContext, JobDeferredError
from cellscribe.core.jobs.registry import JobSubject, PayloadIds
from cellscribe.integrations.scanner.verdicts import Scanner, ScanResult
from cellscribe.integrations.storage.interface import ObjectMissingError, Storage
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.normalisation import topology_repository as repository
from cellscribe.modules.normalisation.file_columns import media_type_of
from cellscribe.modules.normalisation.object_copy import ObjectTooLargeError, stored_copy
from cellscribe.modules.normalisation.settings_common import audit
from cellscribe.modules.normalisation.topology_apply import apply_topology
from cellscribe.modules.normalisation.topology_parse import (
    Parsed,
    TopologyColumnsError,
    TopologyUnreadableError,
    parse_topology,
)
from cellscribe.modules.normalisation.topology_repository import ImportRow

logger = logging.getLogger("cellscribe.normalisation")
STORAGE_SERVICE = "storage"
SCANNER_SERVICE = "scanner"
SCAN_WAIT_SECONDS = 24 * 3600
STEPS = {
    "scanning": "Scanning the file",
    "checking_file": "Checking the file",
    "importing": "Importing sites and cells",
}


class BadImportPayloadError(ValueError):
    pass


def _storage(context: JobContext) -> Storage:
    found = context.service(STORAGE_SERVICE)
    if not isinstance(found, Storage):
        raise LookupError(STORAGE_SERVICE)
    return found


def _scanner(context: JobContext) -> Scanner:
    found = context.service(SCANNER_SERVICE)
    if not isinstance(found, Scanner):
        raise LookupError(SCANNER_SERVICE)
    return found


def _payload(context: JobContext) -> UUID:
    try:
        return UUID(str(context.payload.get("import_id")))
    except ValueError as error:
        raise BadImportPayloadError from error


async def _fail(context: JobContext, import_id: UUID, code: str) -> None:
    async with context.transaction() as session:
        if await repository.mark_failed(session, import_id, code):
            await job_progress(session, context.id)
            await audit(session, "topology.failed", f"net.topology_import:{import_id}", {"code": code})
    logger.warning("site list import %s of job %s failed: %s", import_id, context.id, code)


async def _scan(context: JobContext, row: ImportRow, key: StorageKey) -> bool:
    result: ScanResult = await _scanner(context).scan(_storage(context).chunks(key))
    if result.verdict == "clean":
        return True
    if result.verdict == "infected":
        await _storage(context).delete(key)
        await _fail(context, row.id, "malware_found")
        return False
    age = (datetime.now(UTC) - row.started_at).total_seconds()
    if age >= SCAN_WAIT_SECONDS:
        await _fail(context, row.id, "attempts_exhausted")
        return False
    raise JobDeferredError(int(min(max(age / 4, 60), 900)))


async def _parse(context: JobContext, key: StorageKey) -> Parsed | str:
    async with stored_copy(_storage(context), key) as path:
        media_type = await media_type_of(path)
        if media_type is None:
            return "file_unreadable"
        try:
            return await asyncio.to_thread(parse_topology, path, media_type)
        except TopologyColumnsError:
            return "columns_missing"
        except TopologyUnreadableError:
            return "file_unreadable"


async def _import(context: JobContext, row: ImportRow, parsed: Parsed) -> None:
    await context.set_step("importing")
    async with context.transaction() as session:
        counts = await apply_topology(session, parsed)
        if not await repository.mark_imported(session, row.id, counts):
            return
        await repository.add_rejects(session, row.id, parsed.rejects)
        detail = {
            "import_id": str(row.id),
            "rows": counts.rows,
            "sites": counts.sites,
            "cells": counts.cells,
            "groups": counts.groups,
            "rejected": counts.rejected,
        }
        await job_progress(session, context.id)
        await audit(session, "topology.imported", f"net.topology_import:{row.id}", detail)


async def topology_import(context: JobContext) -> None:
    import_id = _payload(context)
    async with context.transaction() as session:
        row = await repository.read_import(session, import_id)
    if row is None or row.state != "checking" or row.object_key is None:
        return
    key = StorageKey(row.object_key)
    if key.workspace_id != context.workspace_id:
        raise BadImportPayloadError
    await context.set_step("scanning")
    try:
        if not await _scan(context, row, key):
            return
        await context.set_step("checking_file")
        parsed = await _parse(context, key)
    except (ObjectMissingError, ObjectTooLargeError):
        await _fail(context, import_id, "file_unreadable")
        return
    if isinstance(parsed, str):
        await _fail(context, import_id, parsed)
        return
    await _import(context, row, parsed)


async def subjects_of_imports(session: AsyncSession, payloads: PayloadIds) -> Mapping[int, JobSubject]:
    wanted = {job: ids["import_id"] for job, ids in payloads.items() if "import_id" in ids}
    names = await repository.names_of_imports(session, sorted(set(wanted.values())))
    return {job: JobSubject(file_name=names[each]) for job, each in wanted.items() if each in names}


# The topology_import job: scan first (deferring while the scanner is down), parse the CSV, then upsert.
