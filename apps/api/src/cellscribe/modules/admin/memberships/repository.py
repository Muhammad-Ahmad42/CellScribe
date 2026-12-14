from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

LIST = text("SELECT * FROM core.org_memberships(:org, CAST(:cursor AS text), CAST(:ws AS uuid))")
FIND = text("SELECT * FROM core.find_membership(:org, :id)")
CANDIDATES = text("SELECT user_id, display_name, email FROM core.membership_candidates(:org, :ws)")
CHANGE = text("SELECT core.change_membership(:ws, :user, CAST(:role AS text))")
WORKSPACES = text("SELECT id, name FROM core.workspace WHERE organisation_id = :org ORDER BY lower(name), id")
PEOPLE = text("SELECT id, display_name, email FROM core.app_user WHERE id = ANY(CAST(:ids AS uuid[]))")
ADMINS = text("SELECT workspace_id, admins FROM core.org_memberships_counts(:org)")


@dataclass(frozen=True)
class MembershipRow:
    id: UUID
    workspace_id: UUID
    user_id: UUID
    display_name: str | None
    email: str | None
    role: str
    version: int
    started_at: datetime | None
    ended_at: datetime | None


@dataclass(frozen=True)
class Person:
    id: UUID
    display_name: str
    email: str


def row_of(mapping: dict[str, object]) -> MembershipRow:
    def pick(name: str) -> object:
        return mapping.get(name)

    started, ended = pick("started_at"), pick("ended_at")
    name, email = pick("display_name"), pick("email")
    return MembershipRow(
        id=UUID(str(pick("id"))),
        workspace_id=UUID(str(pick("workspace_id"))),
        user_id=UUID(str(pick("user_id"))),
        display_name=None if name is None else str(name),
        email=None if email is None else str(email),
        role=str(pick("role")),
        version=int(str(pick("version"))),
        started_at=started if isinstance(started, datetime) else None,
        ended_at=ended if isinstance(ended, datetime) else None,
    )


async def page(
    session: AsyncSession, org: UUID, cursor: UUID | None, workspace: UUID | None
) -> list[MembershipRow]:
    values = {"org": org, "cursor": None if cursor is None else str(cursor), "ws": workspace}
    return [row_of(dict(each._mapping)) for each in await session.execute(LIST, values)]


async def find(session: AsyncSession, org: UUID, membership_id: UUID) -> MembershipRow | None:
    row = (await session.execute(FIND, {"org": org, "id": membership_id})).first()
    return None if row is None else row_of(dict(row._mapping))


async def candidates(session: AsyncSession, org: UUID, workspace: UUID) -> list[Person]:
    rows = await session.execute(CANDIDATES, {"org": org, "ws": workspace})
    return [Person(r[0], str(r[1]), str(r[2])) for r in rows]


async def change(session: AsyncSession, workspace: UUID, user: UUID, role: str | None) -> bool:
    return bool(await session.scalar(CHANGE, {"ws": workspace, "user": user, "role": role}))


async def workspace_names(session: AsyncSession, org: UUID) -> dict[UUID, str]:
    return {row[0]: str(row[1]) for row in await session.execute(WORKSPACES, {"org": org})}


async def admin_counts(session: AsyncSession, org: UUID) -> dict[UUID, int]:
    return {row[0]: int(row[1]) for row in await session.execute(ADMINS, {"org": org})}


async def people(session: AsyncSession, ids: list[UUID]) -> dict[UUID, Person]:
    rows = await session.execute(PEOPLE, {"ids": ids})
    return {row[0]: Person(row[0], str(row[1]), str(row[2])) for row in rows}


# Calls of the organisation membership definers: the page, one row by ID, the candidates and the change.
