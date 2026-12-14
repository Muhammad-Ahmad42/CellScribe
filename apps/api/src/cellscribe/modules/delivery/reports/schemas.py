from datetime import date, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ReportKind = Literal["daily", "weekly", "monthly", "on_demand"]
ReportStatus = Literal["generating", "built", "waiting_for_approval", "sent", "failed"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class Period(Strict):
    from_: date = Field(alias="from")
    to: date


class Failure(Strict):
    stage: Literal["build", "delivery"]
    at: datetime
    reason: str


class ListName(Strict):
    name: str


class Counts(Strict):
    issues: int = 0
    critical: int = 0
    major: int = 0
    minor: int = 0
    approved_notes: int = 0
    pending_notes: int = 0
    episodes: int = 0
    episode_cells: int = 0


class Report(Strict):
    id: UUID
    title: str
    kind: ReportKind
    period: Period
    scope: dict[str, Any]
    created_at: datetime
    built_at: datetime | None
    status: ReportStatus
    sent_at: datetime | None
    failed_at: datetime | None
    failure: Failure | None
    recipient_list: ListName | None
    approver_label: str | None
    waiting_since: datetime | None
    approval: dict[str, Any] | None
    health_score: int | None
    health_reason: Literal["not_scored_yet", "not_built"] | None
    partial: dict[str, Any] | None
    data_changed_after_sending: bool
    next_due_at: datetime | None
    counts: Counts


class Sheet(Strict):
    id: str
    kind: Literal["kpi", "episodes", "notes", "data_health"]
    title: str
    row_count: int


class Branding(Strict):
    display_name: str
    logo_url: str | None


class ReportRead(Report):
    checked_at: datetime
    run_id: UUID | None
    load_id: UUID | None
    cells: dict[str, int] | None
    branding: Branding
    sheets: list[Sheet]


class ReportPage(Strict):
    checked_at: datetime
    data: list[Report]
    stale: dict[str, Any] | None
    next_cursor: str | None


class JobRef(Strict):
    id: str = Field(pattern=r"^[0-9]+$", max_length=20)


class ReportCreated(Strict):
    report: Report
    schedule: dict[str, Any] | None
    job: JobRef


class ReportCreate(Strict):
    period: Period
    cells: dict[str, Any]
    kpi_slots: list[int] | None
    recipient_list_id: UUID | None
    formats: list[Literal["xlsx", "pdf"]] = Field(max_length=2)
    pdf_theme: Literal["light", "dark"]
    schedule: dict[str, Any] | None


class SheetPage(Strict):
    kind: Literal["table"]
    columns: list[dict[str, Any]]
    data: list[dict[str, Any]]
    total: int
    next_cursor: str | None


# The report schemas of the contract: a report, its read, its page, its creation and a sheet page.
