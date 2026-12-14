from typing import Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import ALREADY_WORKSPACE_ADMIN, NOT_FOUND, ProblemError
from cellscribe.modules.admin.organisations import cursor, repository
from cellscribe.modules.admin.organisations.repository import WorkspaceRow
from cellscribe.modules.admin.organisations.schemas import OrganisationWorkspace, OrganisationWorkspacePage
from cellscribe.modules.admin.organisations.shared import WithheldAction, withheld

CURSOR_KEYS = frozenset({"name", "id"})
ASSIGN: Literal["assign_me_admin"] = "assign_me_admin"


def actions_for(
    context: OrganisationContext, row: WorkspaceRow, roles: dict[UUID, str]
) -> tuple[bool, list[WithheldAction]]:
    if roles.get(row.id) == "workspace_admin":
        return False, []
    if Capability.MEMBERS_MANAGE in context.capabilities:
        return True, []
    return False, [withheld(ASSIGN, "missing_capability", "Only an organisation admin can do this.")]


def workspace_view(
    context: OrganisationContext,
    row: WorkspaceRow,
    counts: dict[UUID, tuple[int, int]],
    roles: dict[UUID, str],
) -> OrganisationWorkspace:
    people, admins = counts.get(row.id, (0, 0))
    allowed, held = actions_for(context, row, roles)
    return OrganisationWorkspace(
        id=row.id,
        name=row.name,
        operator_name=row.operator_name,
        region=row.region,
        time_zone=row.time_zone,
        people_count=people,
        admin_count=admins,
        is_member=row.is_member,
        load=None,
        load_unavailable="error" if row.is_member else "not_member",
        allowed_actions=[ASSIGN] if allowed else [],
        withheld_actions=held,
    )


async def list_workspaces(
    context: OrganisationContext, after: str | None, limit: int
) -> OrganisationWorkspacePage:
    found = cursor.decode(after, CURSOR_KEYS)
    start = None if found is None else (found["name"], cursor_id(found["id"]))
    async with context.transaction() as session:
        rows = await repository.workspaces(session, context.organisation_id, start, limit + 1)
        counts = await repository.counts(session, context.organisation_id)
        roles = await repository.own_roles(session)
    shown = rows[:limit]
    last = shown[-1] if len(rows) > limit else None
    token = None if last is None else cursor.encode({"name": last.name.lower(), "id": str(last.id)})
    return OrganisationWorkspacePage(
        data=[workspace_view(context, row, counts, roles) for row in shown], next_cursor=token
    )


def cursor_id(value: str) -> UUID:
    try:
        return UUID(value)
    except ValueError as error:
        raise cursor.refused() from error


async def one_row(
    session: AsyncSession, context: OrganisationContext, workspace_id: UUID
) -> OrganisationWorkspace:
    rows = await repository.workspaces(session, context.organisation_id, None, 1, only=workspace_id)
    if not rows:
        raise ProblemError(NOT_FOUND)
    counts = await repository.counts(session, context.organisation_id)
    return workspace_view(context, rows[0], counts, await repository.own_roles(session))


async def assign_admin(
    session: AsyncSession, context: OrganisationContext, workspace_id: UUID, user_id: UUID
) -> OrganisationWorkspace:
    await one_row(session, context, workspace_id)
    if not await repository.assign_admin(session, workspace_id, user_id):
        raise ProblemError(ALREADY_WORKSPACE_ADMIN, "That person is already the workspace's admin.")
    return await one_row(session, context, workspace_id)


# I1's rows: the organisation's workspaces with counts and the caller's own actions, and the admin assignment.
