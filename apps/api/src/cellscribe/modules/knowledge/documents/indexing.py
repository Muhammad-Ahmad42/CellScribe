import asyncio
import logging
from datetime import UTC, datetime
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.context import JobContext, JobDeferredError
from cellscribe.integrations.scanner.verdicts import Scanner
from cellscribe.integrations.storage.interface import ObjectMissingError, Storage
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.modules.ai.calls.embedding import metered_embed
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.types import BudgetHeldError, BudgetStoppedError
from cellscribe.modules.knowledge.documents import repository
from cellscribe.modules.knowledge.documents.chunking import chunk_text
from cellscribe.modules.knowledge.documents.reading import UnreadableError, detect_type, read_text
from cellscribe.modules.knowledge.runtime import runtime_of

logger = logging.getLogger("cellscribe.knowledge")
SCANNER_SERVICE = "scanner"
SCAN_WAIT_SECONDS = 120
SCAN_GIVE_UP_SECONDS = 3600


def object_key(workspace_id: UUID, document_id: UUID) -> StorageKey:
    return workspace_key(workspace_id, "knowledge", str(document_id))


async def settle(context: JobContext, document_id: UUID, status: str, count: int, why: str) -> None:
    async with context.transaction() as session:
        await repository.settle(session, document_id, status, count)
        action = "knowledge.document_indexed" if status == "ready" else "knowledge.document_failed"
        await repository.audit(
            session, action, f"ai.kb_document:{document_id}", {"chunks": count, "reason": why}
        )


async def scan(context: JobContext, storage: Storage, key: StorageKey, started: datetime) -> str | None:
    scanner = context.services.get(SCANNER_SERVICE)
    if not isinstance(scanner, Scanner):
        raise LookupError(SCANNER_SERVICE)
    verdict = await scanner.scan(storage.chunks(key))
    if verdict.verdict == "clean":
        return None
    if verdict.verdict == "infected":
        return "infected"
    if (datetime.now(UTC) - started).total_seconds() > SCAN_GIVE_UP_SECONDS:
        return "not_scanned"
    raise JobDeferredError(SCAN_WAIT_SECONDS)


async def embed_chunks(
    context: JobContext, runtime: ModelRuntime, workspace_id: UUID, chunks: list[str]
) -> list[list[float]] | None:
    try:
        result = await metered_embed(context.sessions, runtime, workspace_id, chunks)
    except (BudgetHeldError, BudgetStoppedError) as held:
        seconds = int((held.resets_at - datetime.now(UTC)).total_seconds())
        raise JobDeferredError(max(seconds, 60)) from held
    return result.vectors if result.outcome == "ok" else None


async def read_chunks(storage: Storage, key: StorageKey) -> list[str]:
    data = await storage.get(key)
    kind = detect_type(data)
    if kind is None:
        raise UnreadableError("is not a PDF, Word or text file")
    return chunk_text(await asyncio.to_thread(read_text, data, kind))


async def index_document(context: JobContext, document_id: UUID) -> None:
    workspace_id = context.workspace_id
    storage = context.services.get(STORAGE_SERVICE)
    runtime = runtime_of(context.services)
    if workspace_id is None or not isinstance(storage, Storage) or runtime is None:
        raise LookupError("the indexing job needs a workspace, storage and the model")
    async with context.transaction() as session:
        row = await repository.document_by_id(session, document_id)
    if row is None or row.status != "processing":
        return
    key = object_key(workspace_id, document_id)
    try:
        refused = await scan(context, storage, key, row.created_at)
        chunks = [] if refused else await read_chunks(storage, key)
    except (UnreadableError, ObjectMissingError) as error:
        refused = "file_missing" if isinstance(error, ObjectMissingError) else str(error)
    if refused is not None:
        await settle(context, document_id, "failed", 0, refused)
        return
    vectors = await embed_chunks(context, runtime, workspace_id, chunks) if chunks else None
    if vectors is None:
        await settle(context, document_id, "failed", 0, "embedding_failed")
        return
    async with context.transaction() as session:
        await repository.replace_chunks(
            session,
            document_id,
            [(uuid7(), each, vector) for each, vector in zip(chunks, vectors, strict=True)],
        )
    await settle(context, document_id, "ready", len(chunks), "ok")


# The indexing job: scan the stored file, read its text, chunk it, embed the chunks and mark it ready.
