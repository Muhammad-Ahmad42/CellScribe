from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

HHMM = r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$"
LoadState = Literal["checking", "loaded", "failed", "superseded"]
FileRowState = Literal["checking", "loaded", "late", "failed", "duplicate", "superseded", "not_received"]
FileStepName = Literal[
    "waiting_for_scan", "checking_file", "mapping_columns", "loading_rows", "scoring_health"
]
MissingCode = Literal["still_checking", "file_unreadable", "not_scored_yet"]
RunStateName = Literal["queued", "running", "stopping", "done", "failed", "cancelled", "superseded"]
LoadAction = Literal["start", "replace"]
DayAction = Literal["start", "upload"]
RejectCodeName = Literal["unknown_cell", "bad_date", "outside_period", "repeated_row"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class JobRef(Strict):
    id: str = Field(pattern=r"^[0-9]+$", max_length=20)


class FileLoadAccepted(Strict):
    file_id: UUID
    load_id: UUID
    job: JobRef


class SeverityCounts(Strict):
    all: int = Field(ge=0)
    critical: int = Field(ge=0)
    major: int = Field(ge=0)
    minor: int = Field(ge=0)


class LoadRun(Strict):
    id: UUID
    state: RunStateName
    finished_at: datetime | None
    issue_counts: SeverityCounts | None


class RunRef(Strict):
    id: UUID
    state: RunStateName


class PartialMark(Strict):
    files_loaded: int = Field(ge=0)
    files_expected: int = Field(ge=1)
    load_id: UUID
    missing: list[str] | None = None


class StaleMark(Strict):
    last_file_at: datetime
    usual_at: str | None = Field(pattern=HHMM)


class MissingReason(Strict):
    code: MissingCode
    text: str = Field(min_length=1)


class RejectReason(Strict):
    code: RejectCodeName
    text: str = Field(min_length=1)


class RejectedRow(Strict):
    row: int = Field(ge=1)
    column: str = Field(min_length=1)
    reason: RejectReason


class RejectPage(Strict):
    load_id: UUID
    file_name: str = Field(min_length=1)
    total: int = Field(ge=0)
    data: list[RejectedRow]
    next_cursor: str | None = Field(min_length=1)


class DuplicateOf(Strict):
    load_id: UUID
    loaded_at: datetime


class LoadFile(Strict):
    load_id: UUID | None
    file_id: UUID | None
    file_name: str = Field(min_length=1)
    via: Literal["upload", "mailbox"] | None
    received_at: datetime | None
    usual_at: str | None = Field(pattern=HHMM)
    expected_by: datetime | None
    rows_read: int | None = Field(ge=0)
    rows_rejected: int | None = Field(ge=0)
    slash_zero: int | None = Field(ge=0)
    nil: int | None = Field(ge=0)
    health_score: int | None = Field(ge=0, le=100)
    state: FileRowState
    step: FileStepName | None
    replaced_at: datetime | None
    replaced_by_name: str | None = Field(min_length=1)
    duplicate_of: DuplicateOf | None


class Period(Strict):
    first_day: date
    last_day: date


class LoadCells(Strict):
    expected: int | None = Field(ge=0)
    reported: int = Field(ge=0)


class LoadFigures(Strict):
    slash_zero_share: float | None = Field(ge=0, le=1)
    nil_share: float | None = Field(ge=0, le=1)
    outage_share: float | None = Field(ge=0, le=1)
    missing_cell_days: int | None = Field(ge=0)
    late_files: int | None = Field(ge=0)
    duplicates_refused: int | None = Field(ge=0)


class Load(Strict):
    id: UUID
    state: LoadState
    superseded_by: UUID | None
    period: Period
    health_score: int | None = Field(ge=0, le=100)
    health_missing: MissingReason | None
    health_threshold: int | None = Field(ge=0, le=100)
    cells: LoadCells
    figures: LoadFigures
    partial: PartialMark | None
    files: list[LoadFile]
    rejects: RejectPage | None
    run: LoadRun | None
    allowed_actions: list[LoadAction]
    withheld_actions: list[WithheldAction]
    checked_at: datetime


# The load read models, as the contract shapes them: loads, files, marks, figures and rejected rows.
