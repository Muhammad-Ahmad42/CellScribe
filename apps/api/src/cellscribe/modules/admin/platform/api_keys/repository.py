from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

INSERT = text(
    "INSERT INTO core.api_key (id, workspace_id, name, prefix, key_hash, scopes, created_by, expires_at) "
    "VALUES (:id, core.current_workspace(), :name, :prefix, :hash, :scopes, "
    "core.current_user_id(), :expires)"
)
PAGE = text(
    "SELECT k.id, k.name, k.scopes, k.expires_at, k.created_by, k.created_at, k.expires_at <= now() "
    "FROM core.api_key k WHERE k.revoked_at IS NULL "
    "AND (CAST(:after_at AS timestamptz) IS NULL OR (k.created_at, k.id) < "
    "(CAST(:after_at AS timestamptz), CAST(:after_id AS uuid))) "
    "ORDER BY k.created_at DESC, k.id DESC LIMIT :limit"
)
ONE = text(
    "SELECT k.id, k.name, k.scopes, k.expires_at, k.created_by, k.created_at, k.expires_at <= now() "
    "FROM core.api_key k WHERE k.id = :id"
)
REVOKE = text("UPDATE core.api_key SET revoked_at = now() WHERE id = :id AND revoked_at IS NULL RETURNING id")
NAMES = text("SELECT user_id, display_name FROM core.member_names()")


@dataclass(frozen=True)
class KeyRow:
    id: UUID
    name: str
    scopes: list[str]
    expires_at: datetime | None
    created_by: UUID | None
    created_at: datetime
    expired: bool


def row_of(row: tuple[object, ...]) -> KeyRow:
    scopes = row[2] if isinstance(row[2], list) else []
    return KeyRow(
        id=UUID(str(row[0])),
        name=str(row[1]),
        scopes=[str(each) for each in scopes],
        expires_at=row[3] if isinstance(row[3], datetime) else None,
        created_by=row[4] if isinstance(row[4], UUID) else None,
        created_at=row[5] if isinstance(row[5], datetime) else datetime.min,
        expired=bool(row[6]),
    )


async def insert(session: AsyncSession, values: dict[str, object]) -> None:
    await session.execute(INSERT, values)


async def one(session: AsyncSession, key_id: UUID) -> KeyRow | None:
    row = (await session.execute(ONE, {"id": key_id})).first()
    return None if row is None else row_of(tuple(row))


async def page(session: AsyncSession, after: tuple[datetime, UUID] | None, limit: int) -> list[KeyRow]:
    values = {
        "after_at": None if after is None else after[0],
        "after_id": None if after is None else after[1],
        "limit": limit,
    }
    return [row_of(tuple(row)) for row in await session.execute(PAGE, values)]


async def revoke(session: AsyncSession, key_id: UUID) -> bool:
    return (await session.execute(REVOKE, {"id": key_id})).first() is not None


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return {row[0]: str(row[1]) for row in await session.execute(NAMES)}


# J15's key reads and writes: the hashed row, a keyset page of live keys, revoke, and the creators' names.
