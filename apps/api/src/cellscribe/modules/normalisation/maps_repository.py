from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

META = text(
    "SELECT saved_by, saved_at FROM kpi.column_map "
    "WHERE workspace_id = core.current_workspace() AND source_id = :source AND version = :version"
)
LOCK = text(
    "SELECT pg_advisory_xact_lock(hashtextextended('kpi.column_map:' || core.current_workspace()::text "
    "|| ':' || CAST(:source AS text), 0))"
)


@dataclass(frozen=True)
class MapMeta:
    saved_by: UUID | None
    saved_at: datetime | None


async def map_meta(session: AsyncSession, source_id: UUID, version: int) -> MapMeta:
    row = (await session.execute(META, {"source": source_id, "version": version})).first()
    if row is None or row.saved_by is None:
        return MapMeta(None, None)
    return MapMeta(row.saved_by, row.saved_at)


async def lock_map(session: AsyncSession, source_id: UUID) -> None:
    await session.execute(LOCK, {"source": source_id})


# The column map's save details and the lock that serialises its saves for one source.
