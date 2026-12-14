from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request

from cellscribe.core.access.checks import check_capability
from cellscribe.core.access.workspace import WorkspaceContext, require, support_aware_context
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.http_hardening import trace_id_for
from cellscribe.modules.analysis.results import cause_list, episodes, issue_detail, issue_reads, signatures
from cellscribe.modules.analysis.results.issue_schemas import Issue
from cellscribe.modules.analysis.results.list_schemas import (
    CauseFamilyPage,
    EpisodePage,
    FaultSignaturePage,
    SignatureIssuePage,
)
from cellscribe.modules.analysis.results.schemas import IssuePage, IssueQuery

router = APIRouter()
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]
Family = Literal[
    "capacity", "interference", "coverage", "mobility", "accessibility", "retainability", "transport", "power"
]
Sort = Literal[
    "-fired_cells_today",
    "fired_cells_today",
    "-fired_90d",
    "fired_90d",
    "-last_fired_day",
    "last_fired_day",
    "name",
    "-name",
]
Reader = Annotated[WorkspaceContext, Depends(require(Capability.ISSUES_READ))]


async def causes_context(
    context: Annotated[WorkspaceContext, Depends(support_aware_context)],
) -> WorkspaceContext:
    if Capability.LIBRARY_ACTIONS_READ not in context.capabilities:
        check_capability(Capability.ISSUES_READ, context.capabilities)
    return context


@router.get(
    "/issues",
    operation_id="listIssues",
    response_model=IssuePage,
    tags=["worklist"],
    summary="List ranked issues for a day or a run",
    description=(
        "The day view lists a day's current issues: the latest finished run that covered a cell and KPI "
        "wins. Before any run exists the answer is 200 with no data. Needs issues.read."
    ),
)
async def list_issues(request: Request, context: Reader, query: Annotated[IssueQuery, Query()]) -> IssuePage:
    return await issue_reads.list_issues(context, trace_id_for(request), query)


@router.get(
    "/issues/{issueId}",
    operation_id="getIssue",
    response_model=Issue,
    tags=["worklist"],
    summary="Get one issue",
    description="The issue as D4 shows it, with causes, evidence and signature. Needs issues.read.",
)
async def get_issue(
    context: Reader, issue_id: Annotated[UUID, Path(alias="issueId", description="The issue's ID.")]
) -> Issue:
    return await issue_detail.get_issue(context, issue_id)


@router.get(
    "/episodes",
    operation_id="listEpisodes",
    response_model=EpisodePage,
    tags=["analyses"],
    summary="List a run's network-wide episodes",
    description="By severity, then cells, then start, then ID, with a keyset cursor. Needs issues.read.",
)
async def list_episodes(
    context: Reader,
    run_id: Annotated[UUID, Query(description="The run whose episodes to list.")],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> EpisodePage:
    return await episodes.list_episodes(context, run_id, cursor, limit)


@router.get(
    "/fault-signatures",
    operation_id="listFaultSignatures",
    response_model=FaultSignaturePage,
    tags=["analyses"],
    summary="List the fault signatures with how often each fired",
    description="Counts cover current runs only, a cell once a day. Needs fault_signatures.read.",
)
async def list_fault_signatures(
    context: Annotated[WorkspaceContext, Depends(require(Capability.FAULT_SIGNATURES_READ))],
    family: Annotated[Family | None, Query(description="One family; left out for all.")] = None,
    sort: Annotated[
        Sort, Query(description="The one sorted column, - for descending.")
    ] = "-fired_cells_today",
    limit: Limit = 50,
    cursor: Cursor = None,
) -> FaultSignaturePage:
    return await signatures.list_signatures(context, family, sort, cursor, limit)


@router.get(
    "/fault-signatures/{signatureId}/issues",
    operation_id="listSignatureIssues",
    response_model=SignatureIssuePage,
    tags=["analyses"],
    summary="List the issues a fault signature raised",
    description=(
        "Current runs only, newest day first, then by rank. Needs fault_signatures.read and issues.read."
    ),
    dependencies=[Depends(require(Capability.ISSUES_READ))],
)
async def list_signature_issues(
    context: Annotated[WorkspaceContext, Depends(require(Capability.FAULT_SIGNATURES_READ))],
    signature_id: Annotated[UUID, Path(alias="signatureId", description="The fault signature's ID.")],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> SignatureIssuePage:
    return await signatures.list_signature_issues(context, signature_id, cursor, limit)


@router.get(
    "/causes",
    operation_id="listCauses",
    response_model=CauseFamilyPage,
    tags=["catalogue"],
    summary="List the workspace's cause list by family",
    description=(
        "The eight families, then their causes; a family with no cause is left out. Needs issues.read."
    ),
)
async def list_causes(
    context: Annotated[WorkspaceContext, Depends(causes_context)], limit: Limit = 50, cursor: Cursor = None
) -> CauseFamilyPage:
    return await cause_list.list_causes(context, cursor, limit)


# The results routes of E6, D4 and D7: issues, an issue, episodes, fault signatures, their issues and causes.
