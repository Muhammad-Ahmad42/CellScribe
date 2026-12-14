from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.modules.field.web import visit_reads, visit_writes
from cellscribe.modules.field.web.schemas_visit import Visit, VisitAssignment, VisitCreate, VisitPage
from cellscribe.modules.field.web.visit_reads import DayQuery

router = APIRouter(tags=["field"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.VISITS_READ, release=FlagName.FIELD))]
Planner = Annotated[WorkspaceContext, Depends(require(Capability.VISITS_PLAN, release=FlagName.FIELD))]
Key = Annotated[RequestKey, Depends(request_key)]
VisitId = Annotated[UUID, Path(alias="visitId", description="The field visit's ID.")]
PERSON = r"^(?:unassigned|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"
States = Literal["not_assigned", "assigned", "in_progress", "done"]
DayText = "The day in the workspace's zone; today if left out."


def day_query(
    day: Annotated[date | None, Query(description=DayText)] = None,
    person: Annotated[
        str | None, Query(pattern=PERSON, max_length=36, description="A user or unassigned.")
    ] = None,
    state: Annotated[States | None, Query(description="One state chip.")] = None,
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> DayQuery:
    return DayQuery(day, person, state, limit, cursor)


@router.get(
    "/visits",
    operation_id="listVisits",
    response_model=VisitPage,
    summary="List a day's field visits by engineer (V1)",
    description=(
        "Not assigned first, then by engineer's name, each by due time. A field engineer gets their own "
        "visits only. Needs visits.read; flag field."
    ),
)
async def list_visits(context: Reader, query: Annotated[DayQuery, Depends(day_query)]) -> VisitPage:
    return await visit_reads.day_page(context, query)


@router.post(
    "/visits",
    operation_id="planVisit",
    response_model=Visit,
    status_code=201,
    summary="Plan a field visit (V1)",
    description="Reaches the phone at its next sync. Needs visits.plan; a change also needs changes.",
)
async def plan_visit(context: Planner, body: VisitCreate, asked: Key) -> JSONResponse:
    return await visit_writes.plan_visit(context, asked, body)


@router.get(
    "/visits/{visitId}",
    operation_id="getVisit",
    response_model=Visit,
    summary="Read one field visit (V1)",
    description="The visit in the shape the day's list holds. Needs visits.read; flag field.",
)
async def get_visit(context: Reader, visit_id: VisitId, response: Response) -> Visit:
    shown, version = await visit_reads.one_visit(context, visit_id)
    response.headers["ETag"] = etag(version)
    return shown


@router.patch(
    "/visits/{visitId}",
    operation_id="assignVisit",
    response_model=Visit,
    summary="Assign or reassign a field visit (V1)",
    description="Sets the engineer with If-Match; a visit with sessions keeps its one. Needs visits.plan.",
)
async def assign_visit(
    context: Planner,
    visit_id: VisitId,
    body: VisitAssignment,
    asked: Key,
    expected: Annotated[IfMatch, Depends(if_match)],
) -> JSONResponse:
    return await visit_writes.assign_visit(context, asked, visit_id, body, expected)


# K13's routes: a day of visits, planning, one visit and assigning it.
