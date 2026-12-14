from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.analysis.runs.cells_schemas import RunCells
from cellscribe.modules.analysis.runs.schemas import (
    ActionName,
    JobRef,
    MissingReason,
    PartialMark,
    RunFile,
    RunScopeSummary,
    RunStep,
    SeverityCounts,
    StaleMark,
    StartedRun,
    Strict,
    WithheldAction,
)
from cellscribe.modules.analysis.schemas import RunKind, RunState, Trigger


class RunScopeFull(Strict):
    cells: RunCells
    group_name: str | None
    excluded_cell_ids: list[int]
    cell_count: int = Field(ge=0)
    kpi_slots: list[int] | None
    kpi_count: int | None = Field(ge=1)


class RunListItem(Strict):
    id: UUID
    kind: RunKind
    day: date
    trigger: Trigger
    scope: RunScopeSummary
    started_at: datetime
    finished_at: datetime | None
    state: RunState
    file_count: int = Field(ge=0)
    health_score: int | None = Field(ge=0, le=100)
    health_missing: MissingReason | None
    issue_counts: SeverityCounts | None
    issues_missing: MissingReason | None
    superseded_by: UUID | None
    superseded_by_started_at: datetime | None
    partial: PartialMark | None


class RunPage(Strict):
    data: list[RunListItem]
    next_cursor: str | None = Field(min_length=1)
    stale: StaleMark | None
    allowed_actions: list[Literal["start"]]
    withheld_actions: list[WithheldAction]


class Episodes(Strict):
    count: int = Field(ge=0)
    cells: int = Field(ge=0)


class NoteCounts(Strict):
    waiting: int = Field(ge=0)
    for_you: int = Field(ge=0)
    for_others: int = Field(ge=0)
    approved: int = Field(ge=0)


class FigureCounts(Strict):
    matched: int = Field(ge=0)
    total: int = Field(ge=0)
    held: int = Field(ge=0)


class NotesPart(Strict):
    status: Literal["ok", "unavailable"]
    checked_at: datetime
    trace_id: str | None = Field(min_length=1)
    value: NoteCounts | None


class FiguresPart(Strict):
    status: Literal["ok", "unavailable"]
    checked_at: datetime
    trace_id: str | None = Field(min_length=1)
    value: FigureCounts | None


class RunSummary(Strict):
    issues: SeverityCounts
    episodes: Episodes
    notes: NotesPart
    figures: FiguresPart


class Run(Strict):
    id: UUID
    kind: RunKind
    trigger: Trigger
    day: date
    state: RunState
    scope: RunScopeFull
    started_at: datetime
    finished_at: datetime | None
    file_count: int = Field(ge=0)
    cell_count: int = Field(ge=0)
    health_score: int | None = Field(ge=0, le=100)
    load_id: UUID | None
    report_id: UUID | None
    superseded_by: UUID | None
    superseded_by_started_at: datetime | None
    failure: str | None = Field(min_length=1)
    steps: list[RunStep]
    files: list[RunFile]
    summary: RunSummary | None
    allowed_actions: list[ActionName]
    withheld_actions: list[WithheldAction]
    partial: PartialMark | None
    stale: StaleMark | None
    checked_at: datetime


class RunsStarted(Strict):
    runs: list[StartedRun] = Field(min_length=1, max_length=31)
    job: JobRef


class RunCommandAccepted(Strict):
    run: Run
    job: JobRef


# The response models of listRuns, getRun, startRuns, cancelRun and retryRun, as the contract has them.
