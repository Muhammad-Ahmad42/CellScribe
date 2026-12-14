from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.admin.organisations import repository

LIMIT = 500


@dataclass(frozen=True)
class OrganisationWorkspace:
    id: UUID
    name: str
    is_member: bool


async def organisation_workspaces(
    session: AsyncSession, organisation_id: UUID
) -> list[OrganisationWorkspace]:
    rows = await repository.workspaces(session, organisation_id, None, LIMIT)
    return [OrganisationWorkspace(row.id, row.name, row.is_member) for row in rows]


async def organisation_name(session: AsyncSession, organisation_id: UUID) -> str | None:
    found = await repository.one_organisation(session, organisation_id)
    return None if found is None else found.name


# The organisation's workspaces by name, for the parts that read each one (usage, plan, licence).
