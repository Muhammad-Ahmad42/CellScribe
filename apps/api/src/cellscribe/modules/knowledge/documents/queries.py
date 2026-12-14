from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.knowledge.documents.repository import KINDS_TO_DB, DocumentRow, document_of

NEWEST = text(
    "SELECT d.id, d.title, d.kind, d.status, d.created_at, d.created_by FROM ai.kb_document d "
    "WHERE d.workspace_id = core.current_workspace() AND d.deleted_at IS NULL "
    "AND (CAST(:kind AS text) IS NULL OR d.kind = :kind) "
    "AND (CAST(:at AS timestamptz) IS NULL OR (d.created_at, d.id) < (:at, CAST(:after AS uuid))) "
    "ORDER BY d.created_at DESC, d.id DESC LIMIT :lim"
)
BY_VECTOR = text(
    "SELECT d.id, d.title, d.kind, d.status, d.created_at, d.created_by, b.content "
    "FROM ai.kb_document d JOIN LATERAL (SELECT c.content, c.embedding <=> CAST(:vector AS vector) AS dist "
    "FROM ai.kb_chunk c WHERE c.workspace_id = d.workspace_id AND c.document_id = d.id "
    "ORDER BY dist LIMIT 1) b ON true "
    "WHERE d.workspace_id = core.current_workspace() AND d.deleted_at IS NULL AND d.status = 'ready' "
    "AND (CAST(:kind AS text) IS NULL OR d.kind = :kind) ORDER BY b.dist, d.id LIMIT :lim OFFSET :skip"
)
BY_WORDS = text(
    "SELECT d.id, d.title, d.kind, d.status, d.created_at, d.created_by, h.content "
    "FROM ai.kb_document d JOIN LATERAL (SELECT c.content FROM ai.kb_chunk c "
    "WHERE c.workspace_id = d.workspace_id AND c.document_id = d.id AND c.content ILIKE :pattern "
    "ESCAPE '\\' ORDER BY c.ordinal LIMIT 1) h ON true "
    "WHERE d.workspace_id = core.current_workspace() AND d.deleted_at IS NULL AND d.status = 'ready' "
    "AND (CAST(:kind AS text) IS NULL OR d.kind = :kind) "
    "ORDER BY d.created_at DESC, d.id DESC LIMIT :lim OFFSET :skip"
)
TOTAL = text(
    "SELECT count(*) FROM ai.kb_document WHERE workspace_id = core.current_workspace() "
    "AND deleted_at IS NULL AND (CAST(:kind AS text) IS NULL OR kind = :kind)"
)
TOTAL_READY = text(
    "SELECT count(*) FROM ai.kb_document WHERE workspace_id = core.current_workspace() "
    "AND deleted_at IS NULL AND status = 'ready' AND (CAST(:kind AS text) IS NULL OR kind = :kind)"
)
INDEXING = text(
    "SELECT count(*) FROM ai.kb_document WHERE workspace_id = core.current_workspace() "
    "AND deleted_at IS NULL AND status = 'processing'"
)


@dataclass(frozen=True)
class Found:
    row: DocumentRow
    passage: str | None


def db_kind(kind: str | None) -> str | None:
    return None if kind is None else KINDS_TO_DB[kind]


async def newest(
    session: AsyncSession, kind: str | None, limit: int, after: tuple[datetime, UUID] | None
) -> list[Found]:
    values = {
        "kind": db_kind(kind),
        "lim": limit,
        "at": None if after is None else after[0],
        "after": None if after is None else str(after[1]),
    }
    return [Found(document_of(row), None) for row in (await session.execute(NEWEST, values)).all()]


async def by_vector(
    session: AsyncSession, kind: str | None, vector: str, limit: int, skip: int
) -> list[Found]:
    values = {"kind": db_kind(kind), "vector": vector, "lim": limit, "skip": skip}
    rows = (await session.execute(BY_VECTOR, values)).all()
    return [Found(document_of(row), str(row.content)) for row in rows]


async def by_words(session: AsyncSession, kind: str | None, query: str, limit: int, skip: int) -> list[Found]:
    escaped = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    values = {"kind": db_kind(kind), "pattern": f"%{escaped}%", "lim": limit, "skip": skip}
    rows = (await session.execute(BY_WORDS, values)).all()
    return [Found(document_of(row), str(row.content)) for row in rows]


async def total(session: AsyncSession, kind: str | None, *, ready_only: bool) -> int:
    found = await session.scalar(TOTAL_READY if ready_only else TOTAL, {"kind": db_kind(kind)})
    return int(found or 0)


async def indexing(session: AsyncSession) -> int:
    return int(await session.scalar(INDEXING) or 0)


# The list's SQL: newest first, nearest chunks first by a vector, or chunks holding the words.
