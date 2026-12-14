from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.http_hardening import trace_id_for
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.core.releases import FlagName
from cellscribe.modules.analysis.v1 import triage_service, worklist_service
from cellscribe.modules.analysis.v1.triage_schemas import (
    AssigneeList,
    IssueTriage,
    IssueTriageBatch,
    IssueTriageResults,
    IssueTriageUpdate,
)
from cellscribe.modules.analysis.v1.worklist_params import WorklistParams, to_query
from cellscribe.modules.analysis.v1.worklist_schemas import WorklistPage

router = APIRouter(tags=["worklist"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.ISSUES_READ, release=FlagName.WEB_WORKSPACE))]
Triager = Annotated[WorkspaceContext, Depends(require(Capability.ISSUES_TRIAGE))]
Key = Annotated[RequestKey, Depends(request_key)]


@router.get(
    "/worklist",
    operation_id="listWorklist",
    response_model=WorklistPage,
    summary="List the day's ranked issues with episodes folded",
    description=(
        "D2's list: a network-wide drop is one episode row ranked among the issues, each row with its "
        "triage; dismissed issues leave it. Behind web_workspace. Needs issues.read."
    ),
)
async def list_worklist(context: Reader, params: Annotated[WorklistParams, Query()]) -> WorklistPage:
    return await worklist_service.list_worklist(context, to_query(params))


@router.get(
    "/assignees",
    operation_id="listAssignees",
    response_model=AssigneeList,
    summary="List the people an issue can be assigned to",
    description="The workspace's holders of issues.triage, by name. Needs issues.triage.",
)
async def list_assignees(context: Triager) -> AssigneeList:
    async with context.transaction() as session:
        return await triage_service.list_assignees(session)


@router.post(
    "/issues/triage",
    operation_id="triageIssues",
    response_model=IssueTriageResults,
    summary="Assign, watch or dismiss the selected issues at once",
    description=(
        "Each issue is written on its own with its version and its result returned; an episode reaches its "
        "member issues. The answer is 200 even when some issues fail. Needs issues.triage."
    ),
)
async def triage_issues(
    request: Request, context: Triager, asked: Key, body: IssueTriageBatch
) -> JSONResponse:
    trace = trace_id_for(request)

    async def work(session: AsyncSession) -> Answer:
        return Answer(200, await triage_service.run_batch(session, body, trace))

    return await run_once(context, asked, work)


@router.patch(
    "/issues/{issueId}",
    operation_id="updateIssueTriage",
    response_model=IssueTriage,
    summary="Assign, watch or dismiss one issue",
    description=(
        "Stores the whole triage, so Undo sends the earlier one. If-Match carries the triage version. A "
        "superseded issue answers 409. Needs issues.triage."
    ),
)
async def update_triage(
    context: Triager,
    asked: Key,
    expected: Annotated[IfMatch, Depends(if_match)],
    issue_id: Annotated[UUID, Path(alias="issueId", description="The issue's ID.")],
    body: IssueTriageUpdate,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        done = await triage_service.update_one(session, issue_id, body, expected)
        return Answer(200, done, {"ETag": etag(done.version)})

    return await run_once(context, asked, work)


# The worklist routes of D2, O15 and O16: the folded list, the assignees, the bulk triage and one triage.
