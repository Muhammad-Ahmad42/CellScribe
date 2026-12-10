from collections.abc import Mapping
from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.authz.roles import Role
from cellscribe.core.tenancy import open_transaction

CURRENT_MEMBERSHIP = text(
    """
    SELECT m.role, w.organisation_id
      FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
     WHERE m.workspace_id = :workspace AND m.user_id = core.current_user_id()
       AND m.ended_at IS NULL AND core.is_member(:workspace)
    """
)
OWN_FLAGS = text(
    """
    SELECT f.workspace_id, f.name, f.enabled FROM core.me_flags() f
     WHERE f.workspace_id = :workspace OR f.organisation_id = :organisation
    """
)
ORGANISATION_STANDING = text(
    "SELECT core.is_org_admin(:organisation), core.is_in_organisation(:organisation)"
)
ORGANISATION_FLAGS = text(
    "SELECT f.name, f.enabled FROM core.me_flags() f WHERE f.organisation_id = :organisation"
)


@dataclass(frozen=True)
class FlagOverrides:
    workspace: Mapping[str, bool] = field(default_factory=dict)
    organisation: Mapping[str, bool] = field(default_factory=dict)


@dataclass(frozen=True)
class MembershipRead:
    role: Role
    organisation_id: UUID
    overrides: FlagOverrides


@dataclass(frozen=True)
class OrganisationRead:
    is_admin: bool
    in_organisation: bool
    overrides: FlagOverrides


async def read_flags(session: AsyncSession, workspace_id: UUID, organisation_id: UUID) -> FlagOverrides:
    rows = await session.execute(OWN_FLAGS, {"workspace": workspace_id, "organisation": organisation_id})
    own_workspace: dict[str, bool] = {}
    own_organisation: dict[str, bool] = {}
    for found_workspace, name, enabled in rows:
        target = own_workspace if found_workspace == workspace_id else own_organisation
        target[str(name)] = bool(enabled)
    return FlagOverrides(own_workspace, own_organisation)


async def read_membership(
    sessions: async_sessionmaker[AsyncSession], user_id: UUID, workspace_id: UUID
) -> MembershipRead | None:
    async with open_transaction(sessions, workspace_id=None, user_id=user_id) as session:
        row = (await session.execute(CURRENT_MEMBERSHIP, {"workspace": workspace_id})).first()
        if row is None:
            return None
        organisation_id = row[1]
        overrides = await read_flags(session, workspace_id, organisation_id)
    return MembershipRead(Role(row[0]), organisation_id, overrides)


async def read_organisation(
    sessions: async_sessionmaker[AsyncSession], user_id: UUID, organisation_id: UUID
) -> OrganisationRead:
    async with open_transaction(sessions, workspace_id=None, user_id=user_id) as session:
        standing = (await session.execute(ORGANISATION_STANDING, {"organisation": organisation_id})).one()
        rows = await session.execute(ORGANISATION_FLAGS, {"organisation": organisation_id})
        flags = {str(name): bool(enabled) for name, enabled in rows}
    return OrganisationRead(bool(standing[0]), bool(standing[1]), FlagOverrides(organisation=flags))


# Reads the caller's own membership, organisation standing and flag overrides, with only app.user_id set.
