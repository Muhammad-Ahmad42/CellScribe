import asyncio
from collections.abc import AsyncIterator
from datetime import datetime
from pathlib import Path
from typing import cast
from uuid import UUID

from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.events.progress import job_progress
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.idempotency.upload import upload_hash
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.modules.intake.service import (
    FileRefusedError,
    Received,
    clean_file_name,
    detect,
    member_names,
    person_of,
    wrong_type,
)
from cellscribe.modules.normalisation import topology_repository as repository
from cellscribe.modules.normalisation.settings_common import enqueue
from cellscribe.modules.normalisation.settings_cursors import decode_cursor, encode_cursor
from cellscribe.modules.normalisation.settings_schemas import JobRef
from cellscribe.modules.normalisation.texts import failure_reason, topology_text
from cellscribe.modules.normalisation.topology_repository import ImportRow, NewImport
from cellscribe.modules.normalisation.topology_schemas import (
    ImportState,
    TopologyCode,
    TopologyImport,
    TopologyImportAccepted,
    TopologyImportPage,
    TopologyReason,
    TopologyRejectedRow,
    TopologyRejectPage,
    TopologyTotals,
)

TOPOLOGY_IMPORT = "topology_import"
CHUNK_BYTES = 256 * 1024


def _problem(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail=detail)])


def import_view(row: ImportRow, names: dict[UUID, str]) -> TopologyImport:
    return TopologyImport(
        id=row.id,
        file_name=row.file_name,
        size_bytes=row.size_bytes,
        state=cast(ImportState, row.state),
        started_at=row.started_at,
        finished_at=row.finished_at,
        imported_by=person_of(names, row.imported_by),
        sites=row.sites,
        cells=row.cells,
        groups=row.groups,
        rows_rejected=row.rows_rejected,
        reason=failure_reason(row.failure_code),
        sites_added=row.sites_added,
        cells_updated=row.cells_updated,
    )


async def _kind(path: Path) -> None:
    try:
        found = await asyncio.to_thread(detect, path)
    except FileRefusedError as error:
        raise wrong_type() from error
    if found not in ("csv", "xlsx"):
        raise wrong_type()


async def _chunks(path: Path) -> AsyncIterator[bytes]:
    with path.open("rb") as handle:
        while piece := await asyncio.to_thread(handle.read, CHUNK_BYTES):
            yield piece


async def _record(session: AsyncSession, new: NewImport) -> Answer:
    await repository.insert_import(session, new)
    job = await enqueue(session, TOPOLOGY_IMPORT, {"import_id": str(new.id)}, f"{TOPOLOGY_IMPORT}:{new.id}")
    await repository.set_job(session, new.id, job)
    await job_progress(session, job)
    row = await repository.read_import(session, new.id)
    if row is None:
        raise LookupError("the import row is missing")
    shown = import_view(row, await member_names(session))
    return Answer(202, TopologyImportAccepted.model_validate({"import": shown, "job": JobRef(id=str(job))}))


async def import_topology(
    context: WorkspaceContext, request: Request, storage: Storage, key: str, received: Received
) -> JSONResponse:
    name = clean_file_name(received.name)
    if name is None:
        raise _problem("/file", "This file has no usable name.")
    if received.size == 0:
        raise _problem("/file", "The file is empty.")
    await _kind(received.path)
    fingerprint = upload_hash(request.method, request.url.path, received.sha256, name, None)
    import_id = uuid7()
    stored = StorageKey(workspace_key(context.workspace_id, "topology", str(import_id)).value)
    accepted: list[bool] = []

    async def work(session: AsyncSession) -> Answer:
        answer = await _record(
            session, NewImport(import_id, name, received.sha256, received.size, stored.value)
        )
        accepted.append(True)
        return answer

    await storage.put_stream(stored, _chunks(received.path))
    try:
        reply = await run_once(context, RequestKey(key, fingerprint), work)
    except BaseException:
        await asyncio.shield(storage.delete(stored))
        raise
    if not accepted:
        await storage.delete(stored)
    return reply


async def list_imports(context: WorkspaceContext, cursor: str | None, limit: int) -> TopologyImportPage:
    after = decode_cursor(cursor, (str, str))
    position = None
    if after is not None:
        try:
            position = (datetime.fromisoformat(str(after[0])), UUID(str(after[1])))
        except ValueError as error:
            raise _problem("/cursor", "is not valid") from error
    async with context.transaction() as session:
        rows = await repository.list_imports(session, position, limit + 1)
        names = await member_names(session)
        sites, cells, groups = await repository.totals(session)
    shown = rows[:limit]
    more = encode_cursor(shown[-1].started_at.isoformat(), str(shown[-1].id)) if len(rows) > limit else None
    return TopologyImportPage(
        data=[import_view(row, names) for row in shown],
        next_cursor=more,
        totals=TopologyTotals(sites=sites, cells=cells, groups=groups),
    )


async def list_import_rejects(
    context: WorkspaceContext, import_id: UUID, cursor: str | None, limit: int
) -> TopologyRejectPage:
    after = decode_cursor(cursor, (int, int))
    async with context.transaction() as session:
        row = await repository.read_import(session, import_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        position = None if after is None else (int(after[0]), int(after[1]))
        found = await repository.read_rejects(session, import_id, position, limit + 1)
    shown = found[:limit]
    more = encode_cursor(shown[-1].row_number, shown[-1].id) if len(found) > limit else None
    data = [
        TopologyRejectedRow(
            row=each.row_number,
            column=each.column_name,
            reason=TopologyReason(
                code=cast(TopologyCode, each.reason_code), text=topology_text(each.reason_code)
            ),
        )
        for each in shown
    ]
    return TopologyRejectPage(
        import_id=import_id,
        file_name=row.file_name,
        total=row.rows_rejected or 0,
        data=data,
        next_cursor=more,
    )


# The site list's rules: the idempotent upload that stores the object and queues its job, and the reads.
