from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.analysis.v1.shared import (
    CODE,
    CauseBrief,
    CauseState,
    Coverage,
    GroupBrief,
    ImpactUnit,
    IssueCell,
    KpiRef,
    MissingReason,
    PartialMark,
    RunRef,
    Severity,
    StaleMark,
    Strict,
    WithheldAction,
)


class EpisodeKpi(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    better: Literal["higher", "lower"]
    cell_count: int = Field(ge=1)


class EpisodeImpact(Strict):
    kpi_code: str = Field(pattern=CODE)
    count: int | None = Field(ge=0)
    unit: ImpactUnit


class EpisodeDetail(Strict):
    id: UUID
    name: str = Field(min_length=1)
    severity: Severity
    started_on: date
    ended_on: date | None
    started_at: datetime | None
    cell_count: int = Field(ge=1)
    site_count: int = Field(ge=1)
    kpis: list[EpisodeKpi] = Field(min_length=1)
    groups: list[GroupBrief]
    impact: list[EpisodeImpact]
    cause: CauseBrief | None
    cause_state: CauseState
    load_id: UUID | None
    run: RunRef
    partial: PartialMark | None
    stale: StaleMark | None


class NormalRange(Strict):
    median: float
    low: float
    high: float


class SeriesPoint(Strict):
    day: date
    value: float | None
    low: float | None
    high: float | None
    coverage: Coverage | None
    missing_reason: MissingReason | None


class EpisodeSeries(Strict):
    episode_id: UUID
    kpi: KpiRef
    cell_count: int = Field(ge=1)
    normal: NormalRange | None
    points: list[SeriesPoint]


class EpisodeCell(Strict):
    issue_id: UUID
    cell: IssueCell
    kpi: KpiRef
    value: float | None
    normal: float | None
    missing_reason: MissingReason | None
    impact_count: int | None = Field(ge=0)
    impact_unit: ImpactUnit | None
    severity: Severity


class EpisodeCellPage(Strict):
    data: list[EpisodeCell]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    withheld_actions: list[WithheldAction]


# The contract's episode models: its detail, its series for one KPI and the page of its cells.
