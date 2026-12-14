from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.agent import complaint_detail, complaint_reads, complaint_send
from cellscribe.modules.agent.paging import Page, page_of
from cellscribe.modules.agent.schemas_complaints import (
    Complaint,
    ComplaintApproval,
    ComplaintApprovalRequest,
    ComplaintPage,
)

router = APIRouter(tags=["complaints"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.COMPLAINTS_READ))]
Replier = Annotated[WorkspaceContext, Depends(require(Capability.COMPLAINTS_REPLY))]
Key = Annotated[RequestKey, Depends(request_key)]
ComplaintId = Annotated[UUID, Path(alias="complaintId", description="The complaint's ID, its run's.")]


@router.get(
    "/complaints",
    operation_id="listComplaints",
    response_model=ComplaintPage,
    summary="List complaints, the caller's assigned ones for a care agent",
    description="A care agent gets their assigned complaints; a reader gets all. Needs complaints.read.",
)
async def list_complaints(context: Reader, page: Annotated[Page, Depends(page_of)]) -> ComplaintPage:
    async with context.transaction() as session:
        return await complaint_reads.list_page(session, context, page.cursor, page.limit)


@router.get(
    "/complaints/{complaintId}",
    operation_id="getComplaint",
    response_model=Complaint,
    summary="Get one complaint with its check, draft and approval",
    description="A complaint not assigned to the calling care agent answers 404. Needs complaints.read.",
)
async def get_complaint(context: Reader, complaint_id: ComplaintId) -> Complaint:
    async with context.transaction() as session:
        return await complaint_detail.compose(session, context, complaint_id)


@router.post(
    "/complaints/{complaintId}/send-for-approval",
    operation_id="sendComplaintForApproval",
    response_model=ComplaintApproval,
    status_code=201,
    summary="Send a complaint's reply for approval",
    description=(
        "Asks for the approval of the draft the person saw; a stale hash answers 412, one already sent "
        "409. Nothing is sent until the approver decides. Needs complaints.reply."
    ),
)
async def send_for_approval(
    context: Replier, asked: Key, complaint_id: ComplaintId, body: ComplaintApprovalRequest
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        shown = await complaint_send.send_for_approval(session, context, complaint_id, body.content_hash)
        return Answer(201, ComplaintApproval.model_validate(shown))

    return await run_once(context, asked, work)


# The complaint routes: the list, one complaint and a care agent's send for approval.
