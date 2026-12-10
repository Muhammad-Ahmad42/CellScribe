from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

OWN_USER = text(
    "SELECT u.id, u.display_name, u.email, u.locale FROM core.app_user u WHERE u.id = core.current_user_id()"
)
OWN_ORGANISATIONS = text(
    """
    SELECT o.id, o.name, core.is_org_admin(o.id) FROM core.organisation o
     WHERE core.is_in_organisation(o.id) ORDER BY o.name, o.id
    """
)
OWN_MEMBERSHIPS = text(
    """
    SELECT w.id, w.organisation_id, w.name, w.time_zone, m.role
      FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
     WHERE m.user_id = core.current_user_id() AND m.ended_at IS NULL AND core.is_member(m.workspace_id)
     ORDER BY w.name, w.id
    """
)
OWN_FLAGS = text("SELECT f.organisation_id, f.workspace_id, f.name, f.enabled FROM core.me_flags() f")


@dataclass(frozen=True)
class UserRow:
    id: UUID
    display_name: str
    email: str
    locale: str


@dataclass(frozen=True)
class OrganisationRow:
    id: UUID
    name: str
    is_admin: bool


@dataclass(frozen=True)
class MembershipRow:
    workspace_id: UUID
    organisation_id: UUID
    name: str
    time_zone: str
    role: str


@dataclass(frozen=True)
class FlagRows:
    organisation: dict[UUID, dict[str, bool]] = field(default_factory=dict)
    workspace: dict[UUID, dict[str, bool]] = field(default_factory=dict)


@dataclass(frozen=True)
class MeRows:
    user: UserRow | None
    organisations: list[OrganisationRow]
    memberships: list[MembershipRow]
    flags: FlagRows


async def read_flags(session: AsyncSession) -> FlagRows:
    found = FlagRows()
    for organisation_id, workspace_id, name, enabled in await session.execute(OWN_FLAGS):
        if workspace_id is not None:
            found.workspace.setdefault(workspace_id, {})[str(name)] = bool(enabled)
        elif organisation_id is not None:
            found.organisation.setdefault(organisation_id, {})[str(name)] = bool(enabled)
    return found


async def read_me(session: AsyncSession) -> MeRows:
    user = (await session.execute(OWN_USER)).first()
    organisations = [
        OrganisationRow(row[0], str(row[1]), bool(row[2])) for row in await session.execute(OWN_ORGANISATIONS)
    ]
    memberships = [
        MembershipRow(row[0], row[1], str(row[2]), str(row[3]), str(row[4]))
        for row in await session.execute(OWN_MEMBERSHIPS)
    ]
    return MeRows(
        user=None if user is None else UserRow(user[0], str(user[1]), str(user[2]), str(user[3])),
        organisations=organisations,
        memberships=memberships,
        flags=await read_flags(session),
    )


# Reads the caller's own row, organisations, memberships and flag overrides, with only app.user_id set.
