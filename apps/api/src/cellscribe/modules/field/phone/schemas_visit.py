from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

VisitState = Literal["not_assigned", "assigned", "in_progress", "done"]
TestKind = Literal["download", "upload", "latency", "web"]


class SiteRef(BaseModel):
    code: str
    lat: float | None
    lon: float | None


class OpenIssue(BaseModel):
    severity: str
    kpi_name: str
    day: date
    severity_reason: str


class VisitCell(BaseModel):
    id: int
    name: str
    sector: int
    band: str | None
    pci: int | None
    azimuth_deg: int | None
    lat: float | None
    lon: float | None
    open_issue: OpenIssue | None


class TestPlanRef(BaseModel):
    id: UUID
    name: str


class VisitPoint(BaseModel):
    id: UUID
    number: int
    label: str
    lat: float
    lon: float
    radius_m: float


class RoutePlace(BaseModel):
    lat: float
    lon: float


class VisitRoute(BaseModel):
    length_m: int
    path: list[RoutePlace]


class PersonRef(BaseModel):
    id: UUID
    name: str


class VisitSession(BaseModel):
    id: UUID
    started_at: datetime
    ended_at: datetime | None
    upload: Literal["receiving", "complete"]
    phase: Literal["before", "after"] | None
    last_received_at: datetime


class WithheldAction(BaseModel):
    action: str
    code: str
    reason: str
    required_roles: list[str]


class VisitOut(BaseModel):
    id: UUID
    day: date
    due_at: datetime
    finished_at: datetime | None
    site: SiteRef
    cells: list[VisitCell]
    kind: Literal["issue", "complaint", "change", "site"]
    reason: str
    complaint: None = None
    change: dict[str, object] | None = None
    test_plan: TestPlanRef
    tests: list[TestKind]
    where: Literal["points", "route"]
    point_count: int
    points: list[VisitPoint]
    route: VisitRoute | None
    state: VisitState
    assignee: PersonRef | None
    sessions: list[VisitSession]
    version: int
    allowed_actions: list[Literal["record", "finish"]]
    withheld_actions: list[WithheldAction] = Field(default_factory=list)


class VisitCounts(BaseModel):
    all: int
    not_assigned: int
    assigned: int
    in_progress: int
    done: int


class VisitPageOut(BaseModel):
    data: list[VisitOut]
    next_cursor: str | None
    total: int
    day: date
    counts: VisitCounts
    removed: list[UUID]
    sync_cursor: str | None
    allowed_actions: list[Literal["plan"]] = Field(default_factory=list)
    withheld_actions: list[WithheldAction] = Field(default_factory=list)


class VisitFinish(BaseModel):
    finished_at: datetime


# The phone's view of a visit and its download page, as the contract's Visit and VisitPage describe them.
