from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.admin.memberships import repository
from cellscribe.modules.admin.memberships.repository import MembershipRow, Person
from cellscribe.modules.admin.memberships.roles import role_option
from cellscribe.modules.admin.memberships.schemas import Membership
from cellscribe.modules.admin.organisations.shared import (
    PersonContact,
    WithheldAction,
    WorkspaceRef,
    withheld,
)

LAST_ADMIN = "Every workspace keeps a workspace admin. Make someone else its admin first."


def withheld_for(row: MembershipRow, admins: dict[UUID, int]) -> list[WithheldAction]:
    if row.role != "workspace_admin" or admins.get(row.workspace_id, 0) > 1:
        return []
    return [withheld(action, "last_workspace_admin", LAST_ADMIN) for action in ("change_role", "end")]


def membership_view(
    row: MembershipRow, person: Person | None, names: dict[UUID, str], admins: dict[UUID, int]
) -> Membership:
    held = withheld_for(row, admins)
    name = row.display_name or (person.display_name if person else "Former member")
    email = row.email or (person.email if person else "unknown@invalid")
    return Membership(
        id=row.id,
        user=PersonContact(id=row.user_id, display_name=name, email=email),
        workspace=WorkspaceRef(id=row.workspace_id, name=names.get(row.workspace_id, "Workspace")),
        role=role_option(row.role),
        started_at=row.started_at,
        version=str(row.version),
        devices=[],
        allowed_actions=[] if held else ["change_role", "end"],
        withheld_actions=held,
    )


async def one_view(session: AsyncSession, org: UUID, row: MembershipRow) -> Membership:
    names = await repository.workspace_names(session, org)
    admins = await repository.admin_counts(session, org)
    found = (await repository.people(session, [row.user_id])).get(row.user_id)
    return membership_view(row, found, names, admins)


# The membership row as the contract shows it: person, workspace, role, version and the actions left to take.
