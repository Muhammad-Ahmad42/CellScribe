from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

DIRECTORY = text("SELECT user_id, display_name FROM core.support_directory()")
PAGE = text(
    "SELECT id, grantee_id, grantee_name, granted_by, granted_by_name, reason, starts_at, ends_at, "
    "revoked_at, last_used_at, version FROM core.support_grants_page(NULL, 200)"
)
REVOKERS = text("SELECT id, revoked_by FROM core.support_grant WHERE revoked_by IS NOT NULL")
NAMES = text("SELECT user_id, display_name FROM core.member_names()")
GRANT = text(
    "SELECT core.grant_support(core.current_workspace(), :grantee, "
    "now() + make_interval(hours => CAST(:hours AS integer)), :reason)"
)
EXTEND = text("SELECT core.extend_support_grant(:id, :hours, :version)")
END = text("SELECT core.end_support_grant(:id, :version)")


@dataclass(frozen=True)
class GrantRow:
    id: UUID
    grantee_id: UUID
    grantee_name: str
    granted_by: UUID
    granted_by_name: str
    reason: str
    starts_at: datetime
    ends_at: datetime
    revoked_at: datetime | None
    revoked_by: UUID | None
    last_used_at: datetime | None
    version: int


async def support_people(session: AsyncSession) -> list[tuple[UUID, str]]:
    return [(row.user_id, str(row.display_name)) for row in await session.execute(DIRECTORY)]


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return {row.user_id: str(row.display_name) for row in await session.execute(NAMES)}


async def read_grants(session: AsyncSession) -> list[GrantRow]:
    revokers = {row.id: row.revoked_by for row in await session.execute(REVOKERS)}
    return [
        GrantRow(
            id=row.id,
            grantee_id=row.grantee_id,
            grantee_name=str(row.grantee_name),
            granted_by=row.granted_by,
            granted_by_name=str(row.granted_by_name),
            reason=str(row.reason),
            starts_at=row.starts_at,
            ends_at=row.ends_at,
            revoked_at=row.revoked_at,
            revoked_by=revokers.get(row.id),
            last_used_at=row.last_used_at,
            version=int(row.version),
        )
        for row in await session.execute(PAGE)
    ]


async def give(session: AsyncSession, grantee: UUID, hours: int, reason: str) -> UUID:
    found = await session.scalar(GRANT, {"grantee": grantee, "hours": hours, "reason": reason})
    if not isinstance(found, UUID):
        raise TypeError("core.grant_support returned no grant")
    return found


async def extend(session: AsyncSession, grant_id: UUID, hours: int, version: int) -> int | None:
    found = await session.scalar(EXTEND, {"id": grant_id, "hours": hours, "version": version})
    return None if found is None else int(found)


async def end(session: AsyncSession, grant_id: UUID, version: int) -> int | None:
    found = await session.scalar(END, {"id": grant_id, "version": version})
    return None if found is None else int(found)


# Support grant database access: the definers for the directory, the page, grant, extend and end.
