from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

LIST = text(
    "SELECT id, pattern, kind, note, added_by, added_at FROM intake.sender_allowlist "
    "WHERE workspace_id = core.current_workspace() AND (CAST(:at AS timestamptz) IS NULL "
    "OR (added_at, id) < (CAST(:at AS timestamptz), CAST(:after AS uuid))) "
    "ORDER BY added_at DESC, id DESC LIMIT :limit"
)
INSERT = text(
    "INSERT INTO intake.sender_allowlist (id, workspace_id, pattern, kind, note, added_by) "
    "VALUES (:id, core.current_workspace(), :pattern, :kind, :note, :user) "
    "ON CONFLICT (workspace_id, pattern) DO NOTHING RETURNING id, pattern, kind, note, added_by, added_at"
)
BY_PATTERN = text(
    "SELECT id, pattern, kind, note, added_by, added_at FROM intake.sender_allowlist "
    "WHERE workspace_id = core.current_workspace() AND pattern = :pattern"
)
DELETE = text(
    "DELETE FROM intake.sender_allowlist WHERE workspace_id = core.current_workspace() AND id = :id "
    "RETURNING pattern, kind"
)


@dataclass(frozen=True)
class EntryRow:
    id: UUID
    pattern: str
    kind: str
    note: str | None
    added_by: UUID | None
    added_at: datetime


async def entries(session: AsyncSession, after: tuple[datetime, UUID] | None, limit: int) -> list[EntryRow]:
    values = {"at": after[0] if after else None, "after": after[1] if after else None, "limit": limit}
    return [EntryRow(**row._asdict()) for row in (await session.execute(LIST, values)).all()]


@dataclass(frozen=True)
class NewEntry:
    id: UUID
    pattern: str
    kind: str
    note: str | None
    user: UUID


async def insert(session: AsyncSession, entry: NewEntry) -> EntryRow | None:
    values = {"id": entry.id, "pattern": entry.pattern, "kind": entry.kind, "note": entry.note}
    row = (await session.execute(INSERT, {**values, "user": entry.user})).first()
    return None if row is None else EntryRow(**row._asdict())


async def by_pattern(session: AsyncSession, pattern: str) -> EntryRow | None:
    row = (await session.execute(BY_PATTERN, {"pattern": pattern})).first()
    return None if row is None else EntryRow(**row._asdict())


async def delete(session: AsyncSession, entry_id: UUID) -> tuple[str, str] | None:
    row = (await session.execute(DELETE, {"id": entry_id})).first()
    return None if row is None else (row.pattern, row.kind)


# The sender allowlist's table: a keyset page, an insert that keeps the first, a read by pattern, a delete.
