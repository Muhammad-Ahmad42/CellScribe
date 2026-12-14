from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Request

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.http_hardening import trace_id_for
from cellscribe.core.releases import FlagName
from cellscribe.modules.manager import service
from cellscribe.modules.manager.schemas_operations import Operations, Period
from cellscribe.modules.manager.schemas_overview import ManagerOverview
from cellscribe.modules.manager.schemas_workload import TeamWorkload, WorkloadQueuePage
from cellscribe.modules.manager.workload_sort import DEFAULT_SORT, Sort

router = APIRouter(prefix="/v1/workspaces/{ws}/manager", tags=["manager"])
Read = Annotated[
    WorkspaceContext, Depends(require(Capability.MANAGER_VIEWS_READ, release=FlagName.MANAGER_PAGES))
]
PERSON = r"^(?:unassigned|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"


@router.get(
    "/overview",
    operation_id="getManagerOverview",
    response_model=ManagerOverview,
    summary="Get the manager overview's workspace health (V1)",
    description=(
        "One composed read of availability, issue counts and impact over 14 days, each part with its own "
        "status and 2 seconds to answer. Behind manager_pages. Needs manager_views.read."
    ),
)
async def get_manager_overview(request: Request, context: Read) -> ManagerOverview:
    return await service.get_overview(context, trace_id_for(request))


@router.get(
    "/workload",
    operation_id="getTeamWorkload",
    response_model=TeamWorkload,
    summary="Get the team's workload (V1)",
    description=(
        "Open issues, waiting notes and approvals per person with the longest wait and the median approval "
        "turnaround of 14 days, sorted by one column. Behind manager_pages. Needs manager_views.read."
    ),
)
async def get_team_workload(
    request: Request,
    context: Read,
    sort: Annotated[
        Sort, Query(description="One sorted column; a leading minus sorts high to low.")
    ] = DEFAULT_SORT,
) -> TeamWorkload:
    return await service.get_workload(context, sort, trace_id_for(request))


@router.get(
    "/workload/{person}/queue",
    operation_id="listWorkloadQueue",
    response_model=WorkloadQueuePage,
    dependencies=[Depends(require(Capability.ISSUES_READ))],
    summary="List one person's open issues (V1)",
    description=(
        "The queue panel, longest waiting first, or the issues no one holds for unassigned. Behind "
        "manager_pages. Needs manager_views.read and issues.read."
    ),
)
async def list_workload_queue(
    context: Read,
    person: Annotated[str, Path(pattern=PERSON, max_length=36, description="A user's ID, or unassigned.")],
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> WorkloadQueuePage:
    return await service.list_queue(context, person, limit, cursor)


@router.get(
    "/operations",
    operation_id="getOperations",
    response_model=Operations,
    response_model_by_alias=True,
    summary="Get the operations figures for a period (V1)",
    description=(
        "Emails, replies, reports and data health over 7, 14 or 30 days, each part with its own status. "
        "Behind manager_pages. Needs manager_views.read."
    ),
)
async def get_operations(
    request: Request,
    context: Read,
    period: Annotated[Period, Query(description="The period; 14 days when left out.")] = "14d",
) -> Operations:
    return await service.get_operations(context, period, trace_id_for(request))


# The manager routes: the overview, the team workload with its queue, and the operations figures.
