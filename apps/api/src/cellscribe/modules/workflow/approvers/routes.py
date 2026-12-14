from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.workflow.approvers import service
from cellscribe.modules.workflow.approvers.schemas import Approvers, ApproversUpdate, Candidates
from cellscribe.modules.workflow.reasons import RULES

NAMES_PATTERN = "^(" + "|".join([*RULES, "complaint_assignee"]) + ")$"
router = APIRouter(tags=["settings"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.APPROVERS_MANAGE))]


@router.get(
    "/approvers",
    operation_id="getApprovers",
    response_model=Approvers,
    summary="Get the named approvers and the complaint rota",
    description="Named approvers per type and the complaint rota. The ETag is the form's version.",
)
async def get_approvers(context: Reader, response: Response) -> Approvers:
    async with context.transaction() as session:
        found = await service.read_form(session, context)
    response.headers["ETag"] = etag(found.version)
    return found


@router.put(
    "/approvers",
    operation_id="replaceApprovers",
    response_model=Approvers,
    summary="Replace the named approvers and the complaint rota",
    description=(
        "The whole form in order. Needs If-Match (428 without, 412 on another version) and a key. "
        "Writes the audit event approvers.changed with user IDs. Needs approvers.manage."
    ),
)
async def put_approvers(
    context: Manager,
    asked: Annotated[RequestKey, Depends(request_key)],
    expected: Annotated[IfMatch, Depends(if_match)],
    body: ApproversUpdate,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        found = await service.replace_form(session, context, body, expected)
        return Answer(200, found, {"ETag": etag(found.version)})

    return await run_once(context, asked, work)


@router.get(
    "/approvers/candidates",
    operation_id="listApproverCandidates",
    response_model=Candidates,
    summary="List who may be named for one approval type",
    description="Holders of the type's capability, names and roles only; complaint_assignee: care agents.",
)
async def get_candidates(
    context: Manager,
    subject_type: Annotated[str, Query(pattern=NAMES_PATTERN, description="A type or the rota.")],
) -> Candidates:
    if subject_type != service.ROTA and not RULES[subject_type].editable:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/subject_type", detail="Not named here.")])
    async with context.transaction() as session:
        return await service.candidates(session, subject_type)


# The approvers routes of J10: the form and its version, its replacement and the people who may be named.
