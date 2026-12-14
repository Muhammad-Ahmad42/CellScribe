import asyncio
import hashlib
from dataclasses import dataclass
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.idempotency.upload import upload_hash
from cellscribe.core.ids import uuid7
from cellscribe.core.jobs import repository as jobs
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.intake import service as intake
from cellscribe.modules.knowledge import problems
from cellscribe.modules.knowledge.documents import repository
from cellscribe.modules.knowledge.documents.indexing import object_key
from cellscribe.modules.knowledge.documents.reading import detect_type
from cellscribe.modules.knowledge.schemas import MAX_FILE_BYTES, JobRef, KnowledgeDocumentAccepted
from cellscribe.modules.knowledge.view import document_view

INDEX_KIND = "knowledge_index"
KINDS = ("procedure", "vendor_guide", "past_resolution")


def checked_title(raw: str) -> str:
    title = " ".join(raw.split())
    if not title or len(title) > 200:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/title", detail="Enter a title.")])
    return title


def checked_kind(raw: str) -> str:
    if raw not in KINDS:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/kind", detail="Choose a kind.")])
    return raw


def checked_file(data: bytes) -> None:
    if not data:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/file", detail="Choose a file.")])
    if len(data) > MAX_FILE_BYTES:
        raise ProblemError(problems.FILE_TOO_LARGE, problems.TOO_LARGE_DETAIL)
    if detect_type(data) is None:
        raise ProblemError(problems.UNSUPPORTED_TYPE, problems.WRONG_TYPE_DETAIL)


async def accept(session: AsyncSession, document_id: UUID, title: str, kind: str, sha: bytes) -> Answer:
    await repository.insert_document(session, document_id, title, kind, sha)
    job = await jobs.enqueue(
        session, INDEX_KIND, {"document_id": str(document_id)}, f"{INDEX_KIND}:{document_id}"
    )
    detail = {"title": title, "kind": kind, "sha256": sha.hex()}
    await repository.audit(session, "knowledge.document_added", f"ai.kb_document:{document_id}", detail)
    row = await repository.document_by_id(session, document_id)
    if row is None:
        raise LookupError("the stored document is missing")
    names = await intake.member_names(session)
    body = KnowledgeDocumentAccepted(document=document_view(row, names, 0, None), job=JobRef(id=str(job)))
    return Answer(202, body)


@dataclass(frozen=True)
class NewDocument:
    title: str
    kind: str
    data: bytes
    method: str
    path: str


async def add_document(
    context: WorkspaceContext, storage: Storage, key: str, new: NewDocument
) -> JSONResponse:
    title, kind = checked_title(new.title), checked_kind(new.kind)
    checked_file(new.data)
    sha = hashlib.sha256(new.data).digest()
    document_id = uuid7()
    stored = object_key(context.workspace_id, document_id)
    asked = RequestKey(key, upload_hash(new.method, new.path, sha, f"{title}|{kind}", None))
    done: list[bool] = []

    async def work(session: AsyncSession) -> Answer:
        answer = await accept(session, document_id, title, kind, sha)
        done.append(True)
        return answer

    await storage.put(stored, new.data)
    try:
        reply = await run_once(context, asked, work)
    except BaseException:
        await asyncio.shield(storage.delete(stored))
        raise
    if not done:
        await storage.delete(stored)
    return reply


# Adding a document: the checks, the object stored first, then one idempotent transaction with its job.
