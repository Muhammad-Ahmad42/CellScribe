from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.field.web.schemas_common import (
    PersonRef,
    Phase,
    Strict,
    TestKind,
    TestPlan,
    Upload,
    VisitKind,
    VisitState,
    Where,
    WithheldAction,
)

Severity = Literal["critical", "major", "minor"]
Lat = Field(ge=-90, le=90)
Lon = Field(ge=-180, le=180)


class VisitSite(Strict):
    code: str = Field(min_length=1)
    lat: float | None = Lat
    lon: float | None = Lon


class VisitOpenIssue(Strict):
    severity: Severity
    kpi_name: str = Field(min_length=1)
    day: date
    severity_reason: str = Field(min_length=1)


class VisitCell(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    sector: int = Field(ge=1)
    band: str | None
    pci: int | None = Field(ge=0, le=1007)
    azimuth_deg: int | None = Field(ge=0, le=359)
    lat: float | None = Lat
    lon: float | None = Lon
    open_issue: VisitOpenIssue | None


class VisitComplaint(Strict):
    place: str = Field(min_length=1, max_length=120)
    time_of_day: str | None = Field(min_length=1, max_length=60)
    from_day: date
    to_day: date
    received_at: datetime
    summary: str = Field(min_length=1, max_length=240)


class VisitPoint(Strict):
    id: UUID
    number: int = Field(ge=1)
    label: str = Field(min_length=1)
    lat: float = Lat
    lon: float = Lon
    radius_m: float = Field(gt=0)


class RoutePlace(Strict):
    lat: float = Lat
    lon: float = Lon


class VisitRoute(Strict):
    length_m: int = Field(ge=0)
    path: list[RoutePlace] = Field(min_length=2)


class VisitSession(Strict):
    id: UUID
    started_at: datetime
    ended_at: datetime | None
    upload: Upload
    phase: Phase
    last_received_at: datetime


class VisitChangeDetail(Strict):
    id: UUID
    summary: str = Field(min_length=1)
    ticket_ref: str | None
    status: Literal["planned", "done", "cancelled"]
    planned_at: datetime | None
    done_at: datetime | None
    after_window_end: datetime | None
    window_days: int = Field(ge=1, le=30)
    phase: Literal["baseline", "validation"]
    baseline: dict[str, object] | None
    verdict: dict[str, object] | None


class Visit(Strict):
    id: UUID
    day: date
    due_at: datetime
    finished_at: datetime | None
    site: VisitSite
    cells: list[VisitCell] = Field(min_length=1)
    kind: VisitKind
    reason: str = Field(min_length=1, max_length=120)
    complaint: VisitComplaint | None
    change: VisitChangeDetail | None
    test_plan: TestPlan
    tests: list[TestKind] = Field(min_length=1)
    where: Where
    point_count: int = Field(ge=0)
    points: list[VisitPoint]
    route: VisitRoute | None
    state: VisitState
    assignee: PersonRef | None
    sessions: list[VisitSession]
    version: int = Field(ge=1)
    allowed_actions: list[Literal["assign", "reassign", "record", "finish"]]
    withheld_actions: list[WithheldAction]


class VisitCounts(Strict):
    all: int = Field(ge=0)
    not_assigned: int = Field(ge=0)
    assigned: int = Field(ge=0)
    in_progress: int = Field(ge=0)
    done: int = Field(ge=0)


class VisitPage(Strict):
    data: list[Visit]
    next_cursor: str | None
    total: int = Field(ge=0)
    day: date
    counts: VisitCounts
    removed: list[UUID]
    sync_cursor: str | None
    allowed_actions: list[Literal["plan"]]
    withheld_actions: list[WithheldAction]


class VisitCreate(Strict):
    kind: VisitKind
    reason: str = Field(min_length=1, max_length=120)
    cell_ids: list[int] = Field(min_length=1, max_length=50)
    due_at: datetime
    assignee_id: UUID | None
    test_plan_id: UUID
    where: Where
    change_id: UUID | None
    test_point_ids: list[UUID] = Field(max_length=12)


class VisitAssignment(Strict):
    assignee_id: UUID


# The visit contract models for K13: the planned visit with its parts, the day's page, and the two inputs.
