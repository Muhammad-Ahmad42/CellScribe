from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

CODE = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"
Severity = Literal["critical", "major", "minor"]
Action = Literal["accept", "reject"]
ImpactUnit = Literal["failed", "users", "drops"]
RunKind = Literal["daily", "ad_hoc", "verification"]
RunState = Literal["queued", "running", "stopping", "done", "failed", "cancelled", "superseded"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class HealthPartMeta(Strict):
    status: Literal["ok", "unavailable"]
    checked_at: datetime
    trace_id: str | None = Field(min_length=1)


class Band(Strict):
    low: float
    high: float


class SeverityCounts(Strict):
    all: int = Field(ge=0)
    critical: int = Field(ge=0)
    major: int = Field(ge=0)
    minor: int = Field(ge=0)


class GroupRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability", "superseded"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class LikelyCause(Strict):
    code: str = Field(pattern=CODE)
    family: str = Field(min_length=1)
    name: str = Field(min_length=1)
    confidence_pct: int = Field(ge=0, le=100)
    confidence_word: str = Field(min_length=1)
    allowed_actions: list[Action]
    withheld_actions: list[WithheldAction]


class Spark(Strict):
    values: list[float | None] = Field(min_length=1)
    band: Band | None
    episode_from: date | None


class NoteBrief(Strict):
    state: Literal["waiting", "approved", "rejected", "expired", "none"]
    none_reason: Literal["not_enough_data", "minor"] | None
    approver_name: str | None = Field(min_length=1)
    waiting_for_you: bool
    figure_held: bool


class IssueRow(Strict):
    id: UUID
    rank: int = Field(ge=1)
    cell_name: str = Field(min_length=1)
    episode_name: str | None = Field(min_length=1)
    kpi_name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    value: float | None
    normal: float | None
    missing_reason: str | None = Field(min_length=1)
    impact_count: int | None = Field(ge=0)
    impact_unit: ImpactUnit | None
    likely_cause: LikelyCause | None
    severity: Severity
    trend: Spark
    note: NoteBrief | None


class IssuePage(Strict):
    data: list[IssueRow]
    next_cursor: str | None = Field(min_length=1)
    day: date | None
    run_id: UUID | None
    cell_count: int = Field(ge=0)
    counts: SeverityCounts
    group: GroupRef | None
    checked_at: datetime
    note_part: HealthPartMeta


class IssueQuery(Strict):
    day: date | None = Field(default=None, description="The day, YYYY-MM-DD in the workspace's zone.")
    run_id: UUID | None = Field(default=None, description="The run whose issues to list.")
    severity: Severity | None = Field(default=None, description="One severity; left out for all.")
    group: UUID | None = Field(default=None, description="One group; the counts follow it.")
    one_per_episode: bool = Field(default=False, description="Only the top issue of each episode.")
    limit: int = Field(default=50, ge=1, le=200, description="How many items a page holds.")
    cursor: str | None = Field(default=None, min_length=1, description="The next_cursor of the page before.")


# The contract's issue list models: a ranked row, its likely cause, trend and note, and the page around them.
