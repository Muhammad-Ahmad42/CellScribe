from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.knowledge.documents.repository import vector_text

TOP_CHUNKS = 4
MAX_DISTANCE = 0.75
NEAREST = text(
    "SELECT c.id, c.document_id, d.title, c.content, c.embedding <=> CAST(:vector AS vector) AS distance "
    "FROM ai.kb_chunk c JOIN ai.kb_document d ON d.workspace_id = c.workspace_id AND d.id = c.document_id "
    "WHERE c.workspace_id = core.current_workspace() AND d.deleted_at IS NULL AND d.status = 'ready' "
    "ORDER BY distance, c.id LIMIT :lim"
)


@dataclass(frozen=True)
class Passage:
    chunk_id: UUID
    document_id: UUID
    title: str
    content: str
    distance: float


async def nearest_passages(session: AsyncSession, vector: list[float]) -> list[Passage]:
    rows = (await session.execute(NEAREST, {"vector": vector_text(vector), "lim": TOP_CHUNKS})).all()
    found = [Passage(r.id, r.document_id, r.title, r.content, float(r.distance)) for r in rows]
    return [each for each in found if each.distance <= MAX_DISTANCE]


# The chunks nearest to a question by cosine distance, the closest four within a set distance.
