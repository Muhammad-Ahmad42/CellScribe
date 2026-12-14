from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.problems import (
    ALREADY_ACTIVE,
    ALREADY_DEACTIVATED,
    NOT_FOUND,
    OWN_ACCOUNT,
    ProblemError,
)
from cellscribe.modules.admin.memberships import repository as memberships
from cellscribe.modules.admin.memberships.roles import role_option
from cellscribe.modules.admin.organisations.cursor import uuid_cursor
from cellscribe.modules.admin.organisations.shared import PersonRef, WithheldAction, withheld
from cellscribe.modules.admin.users import repository
from cellscribe.modules.admin.users.duties import duties_of
from cellscribe.modules.admin.users.repository import Mark, UserRow
from cellscribe.modules.admin.users.schemas import OrganisationUser, OrganisationUserPage, UserMembership

OWN = "You can't deactivate your own account."
ADMIN = "The CellScribe team manages organisation admins."


def withheld_for(row: UserRow, caller: UUID) -> list[WithheldAction]:
    held: list[WithheldAction] = []
    if row.id == caller:
        held.append(withheld("deactivate", "own_account", OWN))
    if row.is_org_admin and not row.deactivated:
        held.append(withheld("deactivate", "organisation_admin", ADMIN))
    return held


def user_view(row: UserRow, caller: UUID, lines: list[UserMembership], mark: Mark | None) -> OrganisationUser:
    held = [] if row.deactivated else withheld_for(row, caller)
    by = (
        None if mark is None or mark.by_id is None else PersonRef(id=mark.by_id, name=mark.by_name or "Admin")
    )
    return OrganisationUser(
        id=row.id,
        display_name=row.display_name,
        email=row.email,
        is_org_admin=row.is_org_admin,
        memberships=lines,
        state="deactivated" if row.deactivated else "active",
        deactivated_at=None if mark is None or not row.deactivated else mark.at,
        deactivated_by=by if row.deactivated else None,
        devices=[],
        approver_duties=duties_of(row),
        allowed_actions=["reactivate"] if row.deactivated else ([] if held else ["deactivate"]),
        withheld_actions=held,
    )


async def membership_lines(session: AsyncSession, org: UUID) -> dict[UUID, list[UserMembership]]:
    names = await memberships.workspace_names(session, org)
    lines: dict[UUID, list[UserMembership]] = {}
    cursor: UUID | None = None
    while True:
        rows = await memberships.page(session, org, cursor, None)
        for row in rows:
            line = UserMembership(
                workspace_id=row.workspace_id,
                workspace_name=names.get(row.workspace_id, "Workspace"),
                role=role_option(row.role).label,
            )
            lines.setdefault(row.user_id, []).append(line)
        if len(rows) < 50:
            return lines
        cursor = rows[-1].id


async def one_user(session: AsyncSession, context: OrganisationContext, user_id: UUID) -> OrganisationUser:
    org = context.organisation_id
    rows = [row for row in await repository.all_users(session, org) if row.id == user_id]
    if not rows:
        raise ProblemError(NOT_FOUND)
    lines = (await membership_lines(session, org)).get(user_id, [])
    return user_view(rows[0], context.user_id, lines, (await repository.marks(session, org)).get(user_id))


async def list_users(context: OrganisationContext, cursor: str | None, limit: int) -> OrganisationUserPage:
    after = uuid_cursor(cursor)
    org = context.organisation_id
    async with context.transaction() as session:
        rows = await repository.all_users(session, org)
        lines = await membership_lines(session, org)
        found = await repository.marks(session, org)
    start = 0 if after is None else next((i + 1 for i, r in enumerate(rows) if r.id == after), len(rows))
    shown = rows[start : start + limit]
    more = start + limit < len(rows)
    data = [user_view(r, context.user_id, lines.get(r.id, []), found.get(r.id)) for r in shown]
    return OrganisationUserPage(
        data=data, next_cursor=str(shown[-1].id) if more and shown else None, total=len(rows)
    )


async def deactivate(session: AsyncSession, context: OrganisationContext, user_id: UUID) -> OrganisationUser:
    if user_id == context.user_id:
        raise ProblemError(OWN_ACCOUNT, OWN)
    if not await repository.set_deactivation(session, context.organisation_id, user_id, active=False):
        raise ProblemError(ALREADY_DEACTIVATED)
    return await one_user(session, context, user_id)


async def reactivate(session: AsyncSession, context: OrganisationContext, user_id: UUID) -> OrganisationUser:
    if not await repository.set_deactivation(session, context.organisation_id, user_id, active=True):
        raise ProblemError(ALREADY_ACTIVE)
    return await one_user(session, context, user_id)


# J3's people: the list with a total and memberships, and deactivation and reactivation through the definer.
