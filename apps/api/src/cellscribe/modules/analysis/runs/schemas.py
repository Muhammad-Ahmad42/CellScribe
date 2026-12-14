from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.modules.analysis.schemas import CellsKind, StepKey, StepState

HHMM = r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$"
MissingCode = Literal["not_scored_yet", "file_unreadable", "not_ranked_yet", "stopped_before_ranking"]
FailureCodeName = Literal["file_unreadable", "attempts_exhausted", "unexpected"]
WarningCode = Literal["baseline_days", "template_notes", "figures_held_back"]
ActionName = Literal["cancel", "retry"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class JobRef(Strict):
    id: str = Field(pattern=r"^[0-9]+$", max_length=20)


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class MissingReason(Strict):
    code: MissingCode
    text: str = Field(min_length=1)


class SeverityCounts(Strict):
    all: int = Field(ge=0)
    critical: int = Field(ge=0)
    major: int = Field(ge=0)
    minor: int = Field(ge=0)


class StaleMark(Strict):
    last_file_at: datetime
    usual_at: str | None = Field(pattern=HHMM)


class PartialMark(Strict):
    files_loaded: int = Field(ge=0)
    files_expected: int = Field(ge=1)
    load_id: UUID


class StepFigure(Strict):
    value: float = Field(ge=0)
    of: float | None = Field(ge=0)
    unit: Literal["points", "figures", "issues"]


class StepWarning(Strict):
    code: WarningCode
    count: int = Field(ge=1)
    text: str = Field(min_length=1)


class StepFailure(Strict):
    code: FailureCodeName
    text: str = Field(min_length=1)
    file_name: str | None
    load_id: UUID | None
    rows_rejected: int | None = Field(ge=0)
    attempts: int | None = Field(ge=1)
    trace_id: str | None


class RunStep(Strict):
    key: StepKey
    state: StepState
    started_at: datetime | None
    finished_at: datetime | None
    done_by_load: bool
    figure: StepFigure | None
    warnings: list[StepWarning]
    reason: StepFailure | None


class RunFile(Strict):
    load_id: UUID
    file_name: str = Field(min_length=1)
    health_score: int | None = Field(ge=0, le=100)


class RunScopeSummary(Strict):
    cells: CellsKind
    group_name: str | None
    cell_count: int = Field(ge=0)
    kpi_count: int | None = Field(ge=1)


class StartedRun(Strict):
    id: UUID
    day: date
    job: JobRef


# Shared response models of the runs API: marks, steps, files, missing reasons and the job link.
