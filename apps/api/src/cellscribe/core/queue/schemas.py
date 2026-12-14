from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict

JobState = Literal["waiting", "running", "failed"]
FailureCode = Literal["attempts_exhausted", "timed_out", "step_error"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class JobFile(Strict):
    name: str
    load_id: UUID | None


class JobTarget(Strict):
    kind: Literal["load", "run", "email", "report"]
    id: UUID


class JobFailure(Strict):
    code: FailureCode
    trace_id: str


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability"]
    reason: str
    required_roles: list[str]


class QueueJob(Strict):
    id: str
    label: str
    step: str | None
    state: JobState
    attempts: int
    max_attempts: int
    run_after: datetime
    queued_at: datetime
    started_at: datetime | None
    failed_at: datetime | None
    file: JobFile | None
    target: JobTarget | None
    failure: JobFailure | None
    allowed_actions: list[Literal["retry"]]
    withheld_actions: list[WithheldAction]


class QueueJobPage(Strict):
    data: list[QueueJob]
    next_cursor: str | None


class JobRef(Strict):
    id: str


class JobRetryAccepted(Strict):
    queued: QueueJob
    job: JobRef


class FileInProgress(Strict):
    name: str
    load_id: UUID | None
    step: str
    since: datetime


class JobsSummary(Strict):
    running: int
    waiting: int
    failed: int
    oldest_waiting_at: datetime | None
    files_in_progress: list[FileInProgress]
    checked_at: datetime


# F4's contract shapes: QueueJob, its page, the retry's 202 and the queue summary.
