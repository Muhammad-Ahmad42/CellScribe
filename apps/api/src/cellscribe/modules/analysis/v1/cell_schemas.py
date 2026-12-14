from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.analysis.v1.shared import (
    CODE,
    CauseBrief,
    CauseState,
    GroupBrief,
    KpiRef,
    MissingReason,
    PersonRef,
    Severity,
    Spark,
    StaleMark,
    Strict,
)
from cellscribe.modules.analysis.v1.triage_schemas import TriageState

CellState = Literal["critical", "major", "minor", "normal", "no_data"]
Rat = Literal["NR", "LTE", "UMTS", "GSM"]


class CellSite(Strict):
    id: UUID
    code: str = Field(min_length=1)
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)


class CellOpenIssue(Strict):
    id: UUID
    kpi: KpiRef
    value: float | None
    normal: float | None
    missing_reason: MissingReason | None
    severity: Severity


class CellDetail(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    rat: Rat
    band: str | None = Field(min_length=1)
    sector: int | None = Field(ge=0)
    pci: int | None = Field(ge=0, le=1007)
    azimuth_deg: int | None = Field(ge=0, le=359)
    site: CellSite | None
    groups: list[GroupBrief]
    first_seen: date
    last_seen: date
    state: CellState
    as_of_day: date | None
    granularity: Literal["hourly", "daily"]
    open_issues: list[CellOpenIssue] | None
    stale: StaleMark | None
    version: int = Field(ge=1)


class RightCause(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)


class CellIssueVerdict(Strict):
    verdict: Literal["accepted", "rejected", "not_sure"]
    right_cause: RightCause | None
    by: PersonRef
    at: datetime


class CellIssue(Strict):
    id: UUID
    day: date
    kpi: KpiRef
    value: float | None
    normal: float | None
    missing_reason: MissingReason | None
    cause: CauseBrief | None
    cause_state: CauseState
    verdict: CellIssueVerdict | None
    severity: Severity
    state: TriageState


class CellIssuePage(Strict):
    data: list[CellIssue]
    next_cursor: str | None = Field(min_length=1)


class CellRef(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)


class Handover(Strict):
    value: float | None
    normal: float | None
    attempts: int | None = Field(ge=0)


class CellNeighbour(Strict):
    cell: CellRef
    site: str | None = Field(min_length=1)
    state: CellState
    handover: Handover | None


class NeighbourFinding(Strict):
    kind: Literal["neighbour_outage", "failing_handover_pair", "overshooting"]
    cell: CellRef
    value: float | None
    normal: float | None
    unit: str | None = Field(min_length=1)
    day: date


class CellNeighbours(Strict):
    cell_id: int = Field(ge=1)
    day: date | None
    data: list[CellNeighbour] = Field(max_length=256)
    findings: list[NeighbourFinding]


class EventRef(Strict):
    kind: Literal["change", "issue"]
    id: UUID


class CellEvent(Strict):
    id: str = Field(min_length=1)
    at: datetime
    kind: Literal[
        "parameter_change", "hardware_change", "software_upgrade", "alarm", "registered_change", "kpi_drop"
    ]
    title: str = Field(min_length=1)
    detail: str | None = Field(min_length=1)
    source: str = Field(min_length=1)
    cleared_at: datetime | None
    ref: EventRef | None


class CellEventPage(Strict):
    data: list[CellEvent]
    next_cursor: str | None = Field(min_length=1)


class EventsQuery(Strict):
    first: date = Field(alias="from", description="The first day, YYYY-MM-DD in the workspace's zone.")
    last: date = Field(alias="to", description="The last day, at most 90 days after from.")
    limit: int = Field(default=50, ge=1, le=200, description="How many items a page holds.")
    cursor: str | None = Field(default=None, min_length=1, description="The next_cursor of the page before.")


class Comparison(Strict):
    kind: Literal["target", "normal"]
    value: float


class KpiSummaryItem(Strict):
    kpi_code: str = Field(pattern=CODE)
    kpi_name: str = Field(min_length=1)
    value: float | None
    unit: str = Field(min_length=1)
    comparison: Comparison
    severity: Severity | None
    trend: Spark


class KpiSummary(Strict):
    checked_at: datetime
    day: date
    data: list[KpiSummaryItem]


# The contract's cell models: a cell, its issues, neighbours and events, and Home's key KPIs.
