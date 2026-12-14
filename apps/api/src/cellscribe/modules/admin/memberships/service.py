from uuid import UUID

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.problems import RATE_LIMITED, VALIDATION, FieldError, ProblemError
from cellscribe.core.rate_limits import Rule, take
from cellscribe.modules.admin.memberships import repository
from cellscribe.modules.admin.memberships.roles import role_options
from cellscribe.modules.admin.memberships.schemas import (
    MembershipCandidates,
    MembershipOptions,
    MembershipPage,
    WorkspaceRoleOptions,
)
from cellscribe.modules.admin.memberships.views import membership_view
from cellscribe.modules.admin.organisations.cursor import uuid_cursor
from cellscribe.modules.admin.organisations.shared import PersonContact

SEARCHES = Rule("membership_candidates", 60, 60)
PAGE_SIZE = 50


def unknown_workspace(pointer: str) -> ProblemError:
    error = FieldError(pointer=pointer, detail="is not one of this organisation's workspaces")
    return ProblemError(VALIDATION, errors=[error])


async def list_memberships(
    context: OrganisationContext, workspace: UUID | None, cursor: str | None, limit: int
) -> MembershipPage:
    after = uuid_cursor(cursor)
    async with context.transaction() as session:
        names = await repository.workspace_names(session, context.organisation_id)
        if workspace is not None and workspace not in names:
            raise unknown_workspace("/workspace")
        rows = await repository.page(session, context.organisation_id, after, workspace)
        admins = await repository.admin_counts(session, context.organisation_id)
        people = await repository.people(session, [row.user_id for row in rows])
    shown = rows[:limit]
    more = len(rows) > limit or len(rows) == PAGE_SIZE
    data = [membership_view(row, people.get(row.user_id), names, admins) for row in shown]
    return MembershipPage(data=data, next_cursor=str(shown[-1].id) if more and shown else None)


async def options(context: OrganisationContext) -> MembershipOptions:
    async with context.transaction() as session:
        names = await repository.workspace_names(session, context.organisation_id)
    offered = role_options()
    return MembershipOptions(
        workspaces=[
            WorkspaceRoleOptions(id=key, name=name, role_options=offered) for key, name in names.items()
        ]
    )


async def candidates(
    context: OrganisationContext, workspace: UUID, query: str | None, limit: int
) -> MembershipCandidates:
    async with context.transaction() as session:
        verdict = await take(session, SEARCHES, str(context.user_id))
    if not verdict.allowed:
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(verdict.retry_after)})
    async with context.transaction() as session:
        names = await repository.workspace_names(session, context.organisation_id)
        if workspace not in names:
            raise unknown_workspace("/workspace")
        found = await repository.candidates(session, context.organisation_id, workspace)
    needle = (query or "").strip().lower()
    kept = [p for p in found if not needle or needle in p.display_name.lower() or needle in p.email.lower()]
    return MembershipCandidates(
        data=[PersonContact(id=p.id, display_name=p.display_name, email=p.email) for p in kept[:limit]]
    )


# I2's reads: the organisation's current memberships, the role options and the people who can be added.
