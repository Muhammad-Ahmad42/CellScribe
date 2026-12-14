from dataclasses import dataclass, field
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

PAGE_SIZE = 200
USERS = text(
    "SELECT user_id, display_name, email, is_org_admin, deactivated, approver_duties "
    "FROM core.org_users_page(:org, CAST(:cursor AS uuid), :limit)"
)
MARKS = text(
    "SELECT d.user_id, d.deactivated_at, d.deactivated_by, u.display_name FROM core.deactivation d "
    "LEFT JOIN core.app_user u ON u.id = d.deactivated_by "
    "WHERE d.organisation_id = :org AND d.reactivated_at IS NULL"
)
SET_DEACTIVATION = text("SELECT core.set_deactivation(:org, :user, :active)")


@dataclass(frozen=True)
class UserRow:
    id: UUID
    display_name: str
    email: str
    is_org_admin: bool
    deactivated: bool
    duties: list[dict[str, object]] = field(default_factory=list)


@dataclass(frozen=True)
class Mark:
    at: datetime
    by_id: UUID | None
    by_name: str | None


async def all_users(session: AsyncSession, org: UUID) -> list[UserRow]:
    found: list[UserRow] = []
    cursor: UUID | None = None
    while True:
        rows = await session.execute(USERS, {"org": org, "cursor": cursor, "limit": PAGE_SIZE})
        page = [UserRow(r[0], str(r[1]), str(r[2]), bool(r[3]), bool(r[4]), list(r[5] or [])) for r in rows]
        found.extend(page)
        if len(page) < PAGE_SIZE:
            return found
        cursor = page[-1].id


async def marks(session: AsyncSession, org: UUID) -> dict[UUID, Mark]:
    rows = await session.execute(MARKS, {"org": org})
    return {r[0]: Mark(r[1], r[2], None if r[3] is None else str(r[3])) for r in rows}


async def set_deactivation(session: AsyncSession, org: UUID, user: UUID, *, active: bool) -> bool:
    return bool(await session.scalar(SET_DEACTIVATION, {"org": org, "user": user, "active": active}))


# Calls of the people definers and the deactivation marks an organisation admin may read.
