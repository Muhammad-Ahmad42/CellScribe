from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

ENSURE_SET = text(
    "INSERT INTO intake.file_rule_set (workspace_id, version) VALUES (core.current_workspace(), 1) "
    "ON CONFLICT (workspace_id) DO NOTHING"
)
BUMP = text(
    "UPDATE intake.file_rule_set SET version = version + 1, updated_by = :user, updated_at = now() "
    "WHERE workspace_id = core.current_workspace() AND version = :version RETURNING version"
)
UPSERT = text(
    "INSERT INTO intake.file_rule (workspace_id, media_type, allowed, max_bytes) "
    "VALUES (core.current_workspace(), :media_type, :allowed, :max_bytes) "
    "ON CONFLICT (workspace_id, media_type) DO UPDATE SET allowed = EXCLUDED.allowed, "
    "max_bytes = EXCLUDED.max_bytes"
)


async def ensure_set(session: AsyncSession) -> None:
    await session.execute(ENSURE_SET)


async def bump_version(session: AsyncSession, user: UUID, version: int) -> int | None:
    found = await session.scalar(BUMP, {"user": user, "version": version})
    return int(found) if found is not None else None


async def upsert_rule(session: AsyncSession, media_type: str, allowed: bool, max_bytes: int) -> None:
    await session.execute(UPSERT, {"media_type": media_type, "allowed": allowed, "max_bytes": max_bytes})


# The file rules' writes: the set's row, its version moved on only from the version read, one rule per type.
