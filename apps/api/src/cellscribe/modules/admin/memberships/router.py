from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import (
    OrganisationContext,
    require_any_organisation,
    require_organisation,
)
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once_as_person
from cellscribe.modules.admin.memberships import service, writes
from cellscribe.modules.admin.memberships.schemas import (
    Membership,
    MembershipCandidates,
    MembershipCreate,
    MembershipEnded,
    MembershipOptions,
    MembershipPage,
    MembershipUpdate,
)

router = APIRouter(prefix="/v1/organisations/{organisationId}/memberships", tags=["organisations"])
Fresh = Depends(require_organisation(Capability.MEMBERS_MANAGE, fresh_check=True))
Manage = Depends(require_organisation(Capability.MEMBERS_MANAGE))
MembershipId = Annotated[UUID, Path(alias="membershipId")]


@router.get(
    "",
    operation_id="listMemberships",
    response_model=MembershipPage,
    summary="List who holds which role in the organisation's workspaces",
    description="Current memberships only, 50 a page. Needs members.manage.",
)
async def list_memberships(
    context: Annotated[OrganisationContext, Manage],
    workspace: Annotated[UUID | None, Query(description="One of the organisation's workspaces.")] = None,
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[str | None, Query(min_length=1, description="The page before's next_cursor.")] = None,
) -> MembershipPage:
    return await service.list_memberships(context, workspace, cursor, limit)


@router.post(
    "",
    operation_id="addMembership",
    status_code=201,
    response_model=Membership,
    summary="Give a person in the organisation a role in a workspace",
    description="Needs members.manage and a two-step check from the last 10 minutes.",
)
async def add_membership(
    context: Annotated[OrganisationContext, Fresh],
    asked: Annotated[RequestKey, Depends(request_key)],
    body: MembershipCreate,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await writes.add_membership(session, context, body)

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


@router.get(
    "/options",
    operation_id="getMembershipOptions",
    response_model=MembershipOptions,
    summary="List the workspaces and roles an admin can choose",
    description="Needs users.manage or members.manage.",
)
async def membership_options(
    context: Annotated[
        OrganisationContext,
        Depends(require_any_organisation(Capability.USERS_MANAGE, Capability.MEMBERS_MANAGE)),
    ],
) -> MembershipOptions:
    return await service.options(context)


@router.get(
    "/candidates",
    operation_id="listMembershipCandidates",
    response_model=MembershipCandidates,
    summary="Find people who can be added to a workspace",
    description="People active in the organisation with no role in the workspace. Needs members.manage.",
)
async def membership_candidates(
    context: Annotated[OrganisationContext, Manage],
    workspace: Annotated[UUID, Query(description="The workspace chosen in the form.")],
    q: Annotated[str | None, Query(min_length=1, max_length=80, description="Name or email.")] = None,
    limit: Annotated[int, Query(ge=1, le=50, description="How many people to return.")] = 20,
) -> MembershipCandidates:
    return await service.candidates(context, workspace, q, limit)


@router.patch(
    "/{membershipId}",
    operation_id="changeMembershipRole",
    response_model=Membership,
    summary="Change a person's role in a workspace",
    description="Needs members.manage, If-Match and a two-step check from the last 10 minutes.",
)
async def change_membership_role(
    context: Annotated[OrganisationContext, Fresh],
    expected: Annotated[IfMatch, Depends(if_match)],
    membership_id: MembershipId,
    body: MembershipUpdate,
) -> JSONResponse:
    answer = await writes.change_role(context, expected, membership_id, body)
    return JSONResponse(
        answer.content.model_dump(mode="json"), status_code=answer.status, headers=dict(answer.headers)
    )


@router.post(
    "/{membershipId}/end",
    operation_id="endMembership",
    response_model=MembershipEnded,
    summary="Remove a person's access to a workspace",
    description="Ends the membership and keeps the record. Needs members.manage and a fresh two-step check.",
)
async def end_membership(
    context: Annotated[OrganisationContext, Fresh],
    asked: Annotated[RequestKey, Depends(request_key)],
    membership_id: MembershipId,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await writes.end_membership(session, context, membership_id)

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


# The membership routes of I2 and O12 under an organisation.
