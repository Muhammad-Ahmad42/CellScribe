from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.analysis.results.schemas import (
    CODE,
    Action,
    Band,
    ImpactUnit,
    RunKind,
    RunState,
    Severity,
    Strict,
    WithheldAction,
)


class IssueCell(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    site: str | None = Field(min_length=1)
    sector: int | None = Field(ge=0)
    band: str | None = Field(min_length=1)


class KpiRef(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    better: str


class RunRef(Strict):
    id: UUID
    kind: RunKind
    day: date
    state: RunState
    superseded_by: UUID | None


class PartialMark(Strict):
    files_loaded: int = Field(ge=0)
    files_expected: int = Field(ge=1)
    load_id: UUID


class StaleMark(Strict):
    last_file_at: datetime
    usual_at: str | None = Field(pattern=r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$")


class ImpactCount(Strict):
    value: int | None = Field(ge=0)
    missing_reason: str | None = Field(min_length=1)


class ImpactCounts(Strict):
    failed: ImpactCount
    attempts: ImpactCount
    users: ImpactCount
    attempt_noun: str = Field(min_length=1)
    user_note: str | None = Field(min_length=1)


class EpisodeRef(Strict):
    id: UUID
    name: str = Field(min_length=1)
    started_on: date
    network_wide: bool
    cell_count: int = Field(ge=1)


class CauseLabel(Strict):
    cause_code: str
    verdict: Literal["accepted", "rejected", "not_sure"]
    right_cause_code: str | None
    by_name: str
    by_you: bool
    at: datetime


class Cause(Strict):
    code: str = Field(pattern=CODE)
    family: str = Field(min_length=1)
    name: str = Field(min_length=1)
    line: str = Field(min_length=1)
    confidence_pct: int = Field(ge=0, le=100)
    confidence_word: str = Field(min_length=1)
    signature_id: UUID | None
    label: CauseLabel | None
    allowed_actions: list[Action]
    withheld_actions: list[WithheldAction]


class EvidenceSource(Strict):
    fact_id: str = Field(pattern=r"^[a-z_]+\.[A-Za-z0-9_-]+$")
    file: str = Field(min_length=1)
    first_row: int = Field(ge=1)
    row_count: int = Field(ge=1)


class Evidence(Strict):
    side: str
    text: str = Field(min_length=1)
    sources: list[EvidenceSource] = Field(min_length=1)


class Condition(Strict):
    kpi_name: str = Field(min_length=1)
    condition: str = Field(min_length=1)
    value: float | None
    unit: str = Field(min_length=1)
    met: bool


class SignatureMatch(Strict):
    id: UUID
    family: str = Field(min_length=1)
    name: str = Field(min_length=1)
    fired_cells_today: int = Field(ge=0)
    fired_90d: int = Field(ge=0)
    conditions: list[Condition] = Field(min_length=1)


class MissingReason(Strict):
    code: str
    text: str = Field(min_length=1)


class NotEnoughData(Strict):
    reason: str = Field(min_length=1)
    load_id: UUID


class Issue(Strict):
    id: UUID
    cell: IssueCell
    kpi: KpiRef
    day: date
    run: RunRef
    value: float | None
    normal: float | None
    band: Band | None
    gap: float | None
    lowest_in_days: int | None = Field(ge=1)
    baseline_window_days: int | None = Field(ge=1)
    coverage: None
    partial: PartialMark | None
    stale: StaleMark | None
    severity: Severity
    severity_reason: str = Field(min_length=1)
    impact: ImpactCounts
    episode: EpisodeRef | None
    causes: list[Cause]
    not_enough_data: NotEnoughData | None
    evidence: list[Evidence]
    signature: SignatureMatch | None
    note_id: UUID | None
    missing_reason: MissingReason | None
    impact_count: int | None = Field(ge=0)
    impact_unit: ImpactUnit | None


# The contract's issue model, D4's page: its cell, KPI, run, figures, impact counts, causes and evidence.
