from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

FileState = Literal["received", "checking", "loading", "loaded", "failed", "infected"]
FileStep = Literal["waiting_for_scan", "checking_file", "mapping_columns", "loading_rows", "scoring_health"]
FailureCode = Literal[
    "format_not_recognised",
    "rows_rejected",
    "attempts_exhausted",
    "malware_found",
    "type_not_allowed",
    "archive_limits",
]
FILE_STEPS: frozenset[str] = frozenset(
    {"waiting_for_scan", "checking_file", "mapping_columns", "loading_rows", "scoring_health"}
)


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class FileDays(Strict):
    first: date
    last: date


class FileFailure(Strict):
    code: FailureCode
    text: str = Field(min_length=1)
    rows_rejected: int | None
    trace_id: str | None


class FileStatus(Strict):
    id: UUID
    name: str = Field(min_length=1)
    size_bytes: int = Field(ge=1, le=50_000_000)
    sha256: str = Field(pattern=r"^[0-9a-f]{64}$")
    received_at: datetime
    state: FileState
    step: FileStep | None
    load_id: UUID | None
    health_score: int | None
    days: FileDays | None
    reason: FileFailure | None
    replaces_load_id: UUID | None


class JobRef(Strict):
    id: str = Field(pattern=r"^[0-9]+$", max_length=20)


class FileAccepted(Strict):
    file: FileStatus
    job: JobRef


# The contract's FileStatus, FileStep, FileFailure and the upload's 202: a file as E3 and O11 follow it.
