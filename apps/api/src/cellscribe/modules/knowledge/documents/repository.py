import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import Row, bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

KINDS_TO_DB = {"procedure": "runbook", "vendor_guide": "vendor_guide", "past_resolution": "past_report"}
KINDS_FROM_DB = {"runbook": "procedure", "vendor_guide": "vendor_guide", "past_report": "past_resolution"}
INSERT = text(
    "INSERT INTO ai.kb_document (id, workspace_id, title, kind, file_id, content_sha256, created_by) "
    "VALUES (:id, core.current_workspace(), :title, :kind, :id, :sha, core.current_user_id())"
)
BY_ID = text(
    "SELECT id, title, kind, status, created_at, created_by FROM ai.kb_document "
    "WHERE workspace_id = core.current_workspace() AND id = :id AND deleted_at IS NULL"
)
SETTLE = text(
    "UPDATE ai.kb_document SET status = :status, chunk_count = :count "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
INSERT_CHUNK = text(
    "INSERT INTO ai.kb_chunk (id, workspace_id, document_id, ordinal, content, embedding) "
    "VALUES (:id, core.current_workspace(), :doc, :ordinal, :content, CAST(:vector AS vector))"
)
CLEAR_CHUNKS = text(
    "DELETE FROM ai.kb_chunk WHERE workspace_id = core.current_workspace() AND document_id = :doc"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), COALESCE(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


@dataclass(frozen=True)
class DocumentRow:
    id: UUID
    title: str
    kind: str
    status: str
    created_at: datetime
    created_by: UUID | None


def document_of(row: Row[Any]) -> DocumentRow:
    return DocumentRow(row.id, row.title, KINDS_FROM_DB[row.kind], row.status, row.created_at, row.created_by)


def vector_text(vector: Sequence[float]) -> str:
    return "[" + ",".join(f"{each:.7f}" for each in vector) + "]"


async def insert_document(
    session: AsyncSession, document_id: UUID, title: str, kind: str, sha: bytes
) -> None:
    values = {"id": document_id, "title": title, "kind": KINDS_TO_DB[kind], "sha": sha}
    await session.execute(INSERT, values)


async def document_by_id(session: AsyncSession, document_id: UUID) -> DocumentRow | None:
    row = (await session.execute(BY_ID, {"id": document_id})).first()
    return None if row is None else document_of(row)


async def settle(session: AsyncSession, document_id: UUID, status: str, count: int) -> None:
    await session.execute(SETTLE, {"id": document_id, "status": status, "count": count})


async def replace_chunks(
    session: AsyncSession, document_id: UUID, chunks: Sequence[tuple[UUID, str, Sequence[float]]]
) -> None:
    await session.execute(CLEAR_CHUNKS, {"doc": document_id})
    for ordinal, (chunk_id, content, vector) in enumerate(chunks):
        values = {
            "id": chunk_id,
            "doc": document_id,
            "ordinal": ordinal,
            "content": content,
            "vector": vector_text(vector),
        }
        await session.execute(INSERT_CHUNK, values)


async def audit(session: AsyncSession, action: str, target: str, detail: Mapping[str, object]) -> None:
    body = json.loads(json.dumps(detail, default=str))
    await session.execute(AUDIT, {"action": action, "target": target, "detail": body})


# The documents' SQL: the document row, its chunks with their vectors, its state, and its audit events.
