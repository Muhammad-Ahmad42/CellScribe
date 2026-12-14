from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.problems import (
    CONTENT_CHANGED,
    MEMBERSHIP_EXISTS,
    NOT_FOUND,
    FieldError,
    ProblemError,
)
from cellscribe.modules.admin.memberships import repository
from cellscribe.modules.admin.memberships.repository import MembershipRow
from cellscribe.modules.admin.memberships.roles import check_offered
from cellscribe.modules.admin.memberships.schemas import (
    MembershipCreate,
    MembershipEnded,
    MembershipUpdate,
)
from cellscribe.modules.admin.memberships.service import PAGE_SIZE, unknown_workspace
from cellscribe.modules.admin.memberships.views import one_view

HAS_ROLE = "already has a role in this workspace."


async def find_current(session: AsyncSession, org: UUID, workspace: UUID, user: UUID) -> MembershipRow | None:
    cursor: UUID | None = None
    while True:
        rows = await repository.page(session, org, cursor, workspace)
        for row in rows:
            if row.user_id == user:
                return row
        if len(rows) < PAGE_SIZE:
            return None
        cursor = rows[-1].id


async def add_membership(
    session: AsyncSession, context: OrganisationContext, body: MembershipCreate
) -> Answer:
    org = context.organisation_id
    if body.workspace_id not in await repository.workspace_names(session, org):
        raise unknown_workspace("/workspace_id")
    check_offered(body.role)
    open_to = {each.id for each in await repository.candidates(session, org, body.workspace_id)}
    if body.user_id not in open_to and await find_current(session, org, body.workspace_id, body.user_id):
        error = FieldError(pointer="/user_id", detail=HAS_ROLE, code="already_member")
        raise ProblemError(MEMBERSHIP_EXISTS, HAS_ROLE, errors=[error])
    await repository.change(session, body.workspace_id, body.user_id, body.role)
    row = await find_current(session, org, body.workspace_id, body.user_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return Answer(201, await one_view(session, org, row), {"ETag": etag(row.version)})


async def current_row(session: AsyncSession, org: UUID, membership_id: UUID) -> MembershipRow:
    row = await repository.find(session, org, membership_id)
    if row is None or row.ended_at is not None:
        raise ProblemError(NOT_FOUND)
    return row


async def change_role(
    context: OrganisationContext, expected: IfMatch, membership_id: UUID, body: MembershipUpdate
) -> Answer:
    org = context.organisation_id
    async with context.transaction() as session:
        row = await current_row(session, org, membership_id)
        require_match(expected, row.version)
        check_offered(body.role)
        await repository.change(session, row.workspace_id, row.user_id, body.role)
        again = await repository.find(session, org, membership_id)
        if again is None:
            raise ProblemError(CONTENT_CHANGED)
        return Answer(200, await one_view(session, org, again), {"ETag": etag(again.version)})


async def end_membership(session: AsyncSession, context: OrganisationContext, membership_id: UUID) -> Answer:
    org = context.organisation_id
    row = await current_row(session, org, membership_id)
    await repository.change(session, row.workspace_id, row.user_id, None)
    ended = await repository.find(session, org, membership_id)
    moment = ended.ended_at if ended is not None and ended.ended_at is not None else datetime.now(UTC)
    return Answer(200, MembershipEnded(id=membership_id, ended_at=moment, devices_revoked=0))


# I2's writes: add a person to a workspace, change a role under If-Match, end a membership.
