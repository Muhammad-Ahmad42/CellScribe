from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.workflow import lists
from cellscribe.modules.workflow.decide import decide
from cellscribe.modules.workflow.rules_reads import approval_reasons, approval_rules
from cellscribe.modules.workflow.schemas import (
    ApprovalPage,
    ApprovalReasons,
    ApprovalRules,
    ApprovalsSummary,
    Count,
    DecisionBody,
    Type,
)

router = APIRouter(tags=["approvals"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.APPROVALS_READ))]
Key = Annotated[RequestKey, Depends(request_key)]
ApprovalId = Annotated[UUID, Path(alias="approvalId", description="The approval's ID.")]


@router.get(
    "/approvals",
    operation_id="listApprovals",
    response_model=ApprovalPage,
    summary="List approvals for one of the three tabs",
    description=(
        "Waiting for the caller or for others, oldest first, or decided or expired since 00:00 in the "
        "workspace's zone, newest first. Types whose flag is off are left out. Needs approvals.read."
    ),
)
async def list_approvals(
    context: Reader,
    view: Annotated[lists.View, Query(description="Which tab.")] = "waiting_for_you",
    type: Annotated[Type | None, Query(description="One subject type.")] = None,
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> ApprovalPage:
    async with context.transaction() as session:
        return await lists.list_approvals(session, context, lists.PageQuery(view, type, limit, cursor))


@router.get(
    "/approvals/count",
    operation_id="getApprovalsCount",
    response_model=Count,
    summary="Count the approvals waiting for the caller",
    description="What GET /approvals lists for the caller under waiting_for_you. Needs approvals.read.",
)
async def get_count(context: Reader) -> Count:
    async with context.transaction() as session:
        return Count(count=await lists.count_for_you(session, context))


@router.get(
    "/approvals/summary",
    operation_id="getApprovalsSummary",
    response_model=ApprovalsSummary,
    summary="Count approvals by tab and by type",
    description="The three tab counts and the waiting count by type. Needs approvals.read.",
)
async def get_summary(context: Reader) -> ApprovalsSummary:
    async with context.transaction() as session:
        return await lists.summary(session, context)


@router.get(
    "/approvals/rules",
    operation_id="getApprovalRules",
    response_model=ApprovalRules,
    summary="Get who approves what and the email agent's level",
    description="One row per enabled type with its approvers, and the agent's level. Needs approvals.read.",
)
async def get_rules(context: Reader) -> ApprovalRules:
    async with context.transaction() as session:
        return await approval_rules(session, context)


@router.get(
    "/approvals/reasons",
    operation_id="listApprovalReasons",
    response_model=ApprovalReasons,
    summary="List the reject reasons per subject type",
    description="Each enabled type's reasons with the chip's words and short label. Needs approvals.read.",
)
async def list_reasons(context: Reader) -> ApprovalReasons:
    return approval_reasons(context)


@router.post(
    "/approvals/{approvalId}/decision",
    operation_id="decideApproval",
    summary="Approve or reject an approval",
    description=(
        "Checks in order: 404, 403, 409, 403 for a withheld action, 412, 422. Decides only a pending "
        "approval, enqueues the decision job and writes the audit event. Safe to repeat with the same key."
    ),
)
async def decide_approval(
    context: Reader, asked: Key, approval_id: ApprovalId, body: DecisionBody
) -> JSONResponse:
    return await decide(context, asked, approval_id, body)


# The approvals routes of E7, D1, C1 and O7: the lists, the counts, the rules, the reasons and the decision.
