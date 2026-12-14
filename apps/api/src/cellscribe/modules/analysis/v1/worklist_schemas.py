from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.analysis.v1.shared import (
    CauseBrief,
    CauseState,
    Coverage,
    GroupBrief,
    ImpactUnit,
    IssueCell,
    KpiRef,
    LikelyCause,
    MissingReason,
    PartialMark,
    Severity,
    Spark,
    StaleMark,
    Strict,
)
from cellscribe.modules.analysis.v1.triage_schemas import EpisodeTriage, IssueTriage

IgnoredFilter = Literal["group", "band", "severity", "kpi", "cause", "signature"]


class WorklistIssueRow(Strict):
    kind: Literal["issue"]
    id: UUID
    rank: int = Field(ge=1)
    cell: IssueCell
    kpi: KpiRef
    value: float | None
    normal: float | None
    missing_reason: MissingReason | None
    coverage: Coverage | None
    trend: Spark
    likely_cause: LikelyCause | None
    cause_state: CauseState
    impact_count: int | None = Field(ge=0)
    impact_unit: ImpactUnit | None
    severity: Severity
    triage: IssueTriage


class WorklistEpisodeRow(Strict):
    kind: Literal["episode"]
    id: UUID
    rank: int = Field(ge=1)
    name: str = Field(min_length=1)
    cell_count: int = Field(ge=1)
    days: int = Field(ge=1)
    kpi: KpiRef
    value: float | None
    normal: float | None
    missing_reason: MissingReason | None
    trend: Spark
    cause: CauseBrief | None
    cause_state: CauseState
    impact_count: int | None = Field(ge=0)
    impact_unit: ImpactUnit | None
    severity: Severity
    triage: EpisodeTriage


class SignatureChip(Strict):
    id: UUID
    family: str = Field(min_length=1)
    name: str = Field(min_length=1)


class WorklistPage(Strict):
    data: list[WorklistIssueRow | WorklistEpisodeRow]
    next_cursor: str | None = Field(min_length=1)
    prev_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    day: date
    analysed_days: list[date] = Field(max_length=28)
    run_id: UUID | None
    cells_checked: int | None = Field(ge=0)
    report_id: UUID | None
    group: GroupBrief | None
    signature: SignatureChip | None
    ignored_filters: list[IgnoredFilter]
    partial: PartialMark | None
    stale: StaleMark | None
    checked_at: datetime


# The contract's worklist models: an issue row, a folded episode row and the page around them.
