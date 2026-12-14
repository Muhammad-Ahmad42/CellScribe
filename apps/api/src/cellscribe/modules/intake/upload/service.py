import asyncio
import logging
from collections.abc import AsyncIterator
from pathlib import Path
from uuid import UUID

from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.idempotency.upload import upload_hash
from cellscribe.core.ids import uuid7
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.modules.intake import repository as files
from cellscribe.modules.intake.archives import FileRefusedError
from cellscribe.modules.intake.detect import MEDIA_TYPES, detect
from cellscribe.modules.intake.jobs import INGEST
from cellscribe.modules.intake.names import clean_file_name
from cellscribe.modules.intake.schemas import FileAccepted, JobRef
from cellscribe.modules.intake.service import DuplicateRecord, file_progress, file_status, record_duplicate
from cellscribe.modules.intake.upload import problems, repository
from cellscribe.modules.intake.upload.collector import refused
from cellscribe.modules.intake.upload.receive import Received
from cellscribe.modules.intake.upload.repository import NewFile
from cellscribe.modules.intake.upload.texts import already_received
from cellscribe.modules.intake.upload_source import ensure_upload_source

logger = logging.getLogger("cellscribe.intake")
CHUNK_BYTES = 256 * 1024
UPLOAD_TYPES = ("csv", "xlsx")


async def _chunks(path: Path) -> AsyncIterator[bytes]:
    with path.open("rb") as handle:
        while piece := await asyncio.to_thread(handle.read, CHUNK_BYTES):
            yield piece


async def _kind(path: Path) -> str:
    try:
        found = await asyncio.to_thread(detect, path)
    except FileRefusedError as error:
        raise problems.wrong_type() from error
    if found not in UPLOAD_TYPES:
        raise problems.wrong_type()
    return found


def _replaces(raw: str | None) -> UUID | None:
    if raw is None:
        return None
    try:
        return UUID(raw)
    except ValueError as error:
        raise refused("/replaces_load_id", "Send the load's ID.") from error


def _usable_name(raw: str) -> str:
    name = clean_file_name(raw)
    if name is None:
        raise refused("/file", "This file has no usable name.")
    return name


async def _duplicate(session: AsyncSession, sha256: bytes) -> None:
    earlier = await repository.earlier_file(session, sha256)
    if earlier is None:
        return
    existing = {
        "file_id": str(earlier.file_id),
        "name": earlier.name,
        "loaded_at": earlier.loaded_at.isoformat(),
        "load_id": None if earlier.load_id is None else str(earlier.load_id),
    }
    raise problems.UploadProblemError(
        problems.DUPLICATE_FILE, already_received(earlier.loaded_at), {"existing": existing}
    )


async def _note_duplicate(
    context: WorkspaceContext, key: str, name: str, error: problems.UploadProblemError
) -> None:
    existing = error.extra.get("existing")
    if error.kind is not problems.DUPLICATE_FILE or not isinstance(existing, dict):
        return
    earlier = UUID(str(existing["file_id"]))
    try:
        async with context.transaction() as session:
            source_id = await ensure_upload_source(session)
            await record_duplicate(session, DuplicateRecord(source_id, name, "upload", earlier, key))
    except Exception:
        logger.warning("the refused duplicate of file %s could not be recorded", earlier)


async def _accept(session: AsyncSession, new: NewFile) -> Answer:
    if new.replaces is not None and not await repository.load_exists(session, new.replaces):
        raise refused("/replaces_load_id", "That load isn't in this workspace.")
    await _duplicate(session, new.sha256)
    if not await repository.insert_file(session, new):
        await _duplicate(session, new.sha256)
    job = await files.enqueue(session, INGEST, {"file_id": str(new.id)}, f"{INGEST}:{new.id}")
    await repository.set_job(session, new.id, job)
    await file_progress(session, new.id)
    await repository.audit_upload(session, new)
    row = await files.file_by_id(session, new.id)
    if row is None:
        raise LookupError("the stored file is missing")
    body = FileAccepted(file=file_status(row, "waiting_for_scan"), job=JobRef(id=str(job)))
    return Answer(202, body)


async def upload_file(
    context: WorkspaceContext, request: Request, storage: Storage, key: str, received: Received
) -> JSONResponse:
    name = _usable_name(received.name)
    replaces = _replaces(received.replaces)
    kind = await _kind(received.path)
    fingerprint = upload_hash(request.method, request.url.path, received.sha256, name, replaces)
    file_id = uuid7()
    key_in_store = StorageKey(workspace_key(context.workspace_id, "files", str(file_id)).value)
    accepted: list[bool] = []

    async def work(session: AsyncSession) -> Answer:
        source_id = await ensure_upload_source(session)
        new = NewFile(
            file_id,
            source_id,
            name,
            MEDIA_TYPES[kind],
            received.size,
            received.sha256,
            key_in_store.value,
            replaces,
        )
        answer = await _accept(session, new)
        accepted.append(True)
        return answer

    await storage.put_stream(key_in_store, _chunks(received.path))
    try:
        reply = await run_once(context, RequestKey(key, fingerprint), work)
    except BaseException as error:
        await asyncio.shield(storage.delete(key_in_store))
        if isinstance(error, problems.UploadProblemError):
            await _note_duplicate(context, key, name, error)
        raise
    if not accepted:
        await storage.delete(key_in_store)
    return reply


# The upload: name, type and replaced load checked, the object stored first, then one idempotent transaction.
