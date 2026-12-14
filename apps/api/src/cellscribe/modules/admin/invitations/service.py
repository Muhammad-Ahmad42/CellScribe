from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.problems import INVITATION_NOT_OPEN, NOT_FOUND, RATE_LIMITED, ProblemError
from cellscribe.core.rate_limits import Rule, take
from cellscribe.modules.admin.invitations import mailer, repository
from cellscribe.modules.admin.invitations.repository import InvitationRow
from cellscribe.modules.admin.invitations.schemas import (
    OrganisationInvitation,
    OrganisationInvitationPage,
    WorkspaceInvitationPage,
)
from cellscribe.modules.admin.invitations.views import invitation_view, organisation_view
from cellscribe.modules.admin.memberships import repository as memberships
from cellscribe.modules.admin.organisations.cursor import uuid_cursor
from cellscribe.modules.admin.organisations.shared import WithheldAction

RESENDS = Rule("invitation_resend", 5, 86400)
NOT_OPEN = "This invitation is no longer open."


async def take_or_refuse(session: AsyncSession, rule: Rule, subject: str) -> None:
    verdict = await take(session, rule, subject)
    if not verdict.allowed:
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(verdict.retry_after)})


async def list_invitations(
    context: OrganisationContext, cursor: str | None, limit: int
) -> OrganisationInvitationPage:
    after = uuid_cursor(cursor)
    org = context.organisation_id
    async with context.transaction() as session:
        rows = await repository.all_member_invitations(session, org)
        names = await memberships.workspace_names(session, org)
    start = 0 if after is None else next((i + 1 for i, r in enumerate(rows) if r.id == after), len(rows))
    shown = rows[start : start + limit]
    more = start + limit < len(rows)
    return OrganisationInvitationPage(
        data=[organisation_view(row, names) for row in shown],
        next_cursor=str(shown[-1].id) if more and shown else None,
        total=len(rows),
    )


def setup_withheld(context: WorkspaceContext) -> list[WithheldAction]:
    if Capability.SETTINGS_MANAGE in context.capabilities:
        return []
    roles = list(required_roles_text(Capability.SETTINGS_MANAGE))
    reason = "Only a workspace admin opens setup."
    return [
        WithheldAction(action="open_setup", code="missing_capability", reason=reason, required_roles=roles)
    ]


async def list_workspace_invitations(
    context: WorkspaceContext, cursor: str | None, limit: int
) -> WorkspaceInvitationPage:
    after = uuid_cursor(cursor)
    async with context.transaction() as session:
        rows = await repository.workspace_page(session, after, limit + 1)
        names = await memberships.workspace_names(session, context.organisation_id)
    shown = rows[:limit]
    return WorkspaceInvitationPage(
        data=[invitation_view(row, names) for row in shown],
        next_cursor=str(shown[-1].id) if len(rows) > limit else None,
        withheld_actions=setup_withheld(context),
    )


async def find(session: AsyncSession, org: UUID, invitation_id: UUID) -> InvitationRow:
    for row in await repository.all_member_invitations(session, org):
        if row.id == invitation_id:
            return row
    raise ProblemError(NOT_FOUND)


async def resend(
    session: AsyncSession, context: OrganisationContext, invitation_id: UUID, made: list[mailer.Queued]
) -> OrganisationInvitation:
    org = context.organisation_id
    row = await find(session, org, invitation_id)
    if row.state not in ("waiting", "expired"):
        raise ProblemError(INVITATION_NOT_OPEN, NOT_OPEN)
    await take_or_refuse(session, RESENDS, str(invitation_id))
    await repository.resend(session, invitation_id)
    made.append((invitation_id, row.workspace_id, row.email))
    names = await memberships.workspace_names(session, org)
    return organisation_view(await find(session, org, invitation_id), names)


async def withdraw(
    session: AsyncSession, context: OrganisationContext, invitation_id: UUID
) -> OrganisationInvitation:
    org = context.organisation_id
    row = await find(session, org, invitation_id)
    if row.state not in ("waiting", "expired") or not await repository.withdraw(session, invitation_id):
        raise ProblemError(INVITATION_NOT_OPEN, NOT_OPEN)
    names = await memberships.workspace_names(session, org)
    return organisation_view(await find(session, org, invitation_id), names)


# J3's and B6's invitation reads, and the resend and withdraw of one open invitation.
