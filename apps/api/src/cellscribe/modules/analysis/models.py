from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from cellscribe.modules.analysis.schemas import (
    RunKind,
    RunScope,
    RunState,
    ScopeKind,
    Severity,
    StepKey,
    StepState,
)


@dataclass(frozen=True)
class RunRow:
    id: UUID
    kind: RunKind
    scope_kind: ScopeKind
    day: date
    scope: RunScope
    state: RunState
    failed_step: StepKey | None
    started_by: UUID | None
    health_score: int | None
    superseded_by: UUID | None
    started_at: datetime
    finished_at: datetime | None
    version: int
    cell_count: int
    job_id: int | None


@dataclass(frozen=True)
class StepRow:
    key: StepKey
    state: StepState
    started_at: datetime | None
    finished_at: datetime | None
    figure: dict[str, object] | None
    warnings: list[dict[str, object]]
    failure: dict[str, object] | None
    done_by_load: bool


@dataclass(frozen=True)
class IssueRow:
    id: UUID
    cell_id: int
    slot: int
    value: float | None
    baseline: float | None
    band_low: float | None
    band_high: float | None
    gap: float | None
    impact: float
    rank: int
    severity: Severity
    severity_reason: str | None
    not_enough_data: bool
    episode_id: UUID | None
    group_id: UUID | None


@dataclass(frozen=True)
class CauseRow:
    issue_id: UUID
    rank: int
    family: str
    code: str
    probability: float
    signature_id: UUID | None


@dataclass(frozen=True)
class JobHealth:
    id: int
    state: str
    attempts: int
    max_attempts: int


# Row types the repositories return: a run, a step, an issue, a cause and a job's health.
