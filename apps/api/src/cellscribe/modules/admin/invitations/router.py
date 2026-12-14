from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn, signed_in
from cellscribe.core.access.workspace import WorkspaceContext, require_with_organisation
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once_as_person
from cellscribe.modules.admin.invitations import mailer, public, sending, service
from cellscribe.modules.admin.invitations.client import client_address
from cellscribe.modules.admin.invitations.schemas import (
    InvitationAccepted,
    InvitationPreview,
    InvitationsSend,
    InvitationsSent,
    InvitationToken,
    OrganisationInvitation,
    OrganisationInvitationPage,
    WorkspaceInvitationPage,
)

router = APIRouter(prefix="/v1", tags=["invitations"])
Manage = Depends(require_organisation(Capability.USERS_MANAGE))
Fresh = Depends(require_organisation(Capability.USERS_MANAGE, fresh_check=True))
InvitationId = Annotated[UUID, Path(alias="invitationId")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The page before's next_cursor.")]
ORG = "/organisations/{organisationId}/invitations"


@router.post(
    "/invitations/preview",
    operation_id="previewInvitation",
    response_model=InvitationPreview,
    summary="Read an invitation before signing in",
    description="By token, for whoever holds it. Rate-limited per client address before the lookup.",
)
async def preview_invitation(
    request: Request, response: Response, body: InvitationToken
) -> InvitationPreview:
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    return await public.preview(runtime_of(request).sessions, client_address(request), body.token)


@router.post(
    "/invitations/accept",
    operation_id="acceptInvitation",
    response_model=InvitationAccepted,
    summary="Join the workspace or organisation an invitation names",
    description="The signed-in person's verified address must be the invited one.",
)
async def accept_invitation(
    request: Request,
    caller: Annotated[SignedIn, Depends(signed_in)],
    asked: Annotated[RequestKey, Depends(request_key)],
    body: InvitationToken,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await public.accept(session, body.token)

    return await run_once_as_person(runtime_of(request).sessions, caller.user_id, asked, work)


@router.get(
    ORG,
    operation_id="listOrganisationInvitations",
    response_model=OrganisationInvitationPage,
    summary="List the organisation's invitations",
    description="Newest first, with a total. Needs users.manage.",
)
async def list_organisation_invitations(
    context: Annotated[OrganisationContext, Manage], limit: Limit = 50, cursor: Cursor = None
) -> OrganisationInvitationPage:
    return await service.list_invitations(context, cursor, limit)


@router.post(
    ORG,
    operation_id="sendInvitations",
    status_code=201,
    response_model=InvitationsSent,
    summary="Invite people to the organisation's workspaces",
    description="Up to 20 people, checked as a whole. Needs users.manage and a fresh two-step check.",
)
async def send_invitations(
    context: Annotated[OrganisationContext, Fresh],
    asked: Annotated[RequestKey, Depends(request_key)],
    body: InvitationsSend,
) -> JSONResponse:
    made: list[mailer.Queued] = []

    async def work(session: AsyncSession) -> Answer:
        return await sending.send(session, context, body, made)

    answer = await run_once_as_person(context.sessions, context.user_id, asked, work)
    await mailer.queue_invitations(context, made)
    return answer


@router.post(
    ORG + "/{invitationId}/resend",
    operation_id="resendInvitation",
    response_model=OrganisationInvitation,
    summary="Send an invitation again",
    description="A new link and a new week. Needs users.manage and a fresh two-step check.",
)
async def resend_invitation(
    context: Annotated[OrganisationContext, Fresh],
    asked: Annotated[RequestKey, Depends(request_key)],
    invitation_id: InvitationId,
) -> JSONResponse:
    made: list[mailer.Queued] = []

    async def work(session: AsyncSession) -> Answer:
        return Answer(200, await service.resend(session, context, invitation_id, made))

    answer = await run_once_as_person(context.sessions, context.user_id, asked, work)
    await mailer.queue_invitations(context, made)
    return answer


@router.post(
    ORG + "/{invitationId}/withdraw",
    operation_id="withdrawInvitation",
    response_model=OrganisationInvitation,
    summary="Withdraw a waiting invitation",
    description="The link stops working. Needs users.manage and a fresh two-step check.",
)
async def withdraw_invitation(
    context: Annotated[OrganisationContext, Fresh],
    asked: Annotated[RequestKey, Depends(request_key)],
    invitation_id: InvitationId,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(200, await service.withdraw(session, context, invitation_id))

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


@router.get(
    "/workspaces/{ws}/invitations",
    operation_id="listWorkspaceInvitations",
    response_model=WorkspaceInvitationPage,
    summary="List a workspace's invitations",
    description="Needs membership and users.manage in the workspace's organisation.",
)
async def list_workspace_invitations(
    context: Annotated[WorkspaceContext, Depends(require_with_organisation(Capability.USERS_MANAGE))],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> WorkspaceInvitationPage:
    return await service.list_workspace_invitations(context, cursor, limit)


# The invitation routes: A2's preview and accept, J3's and O12's organisation routes, B6's workspace list.
