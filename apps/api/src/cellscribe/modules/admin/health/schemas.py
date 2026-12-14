from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.core.queue.schemas import JobsSummary
from cellscribe.modules.intake.mailboxes.schemas import Mailbox

HHMM = r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$"
AlertKind = Literal[
    "mailbox_disconnected",
    "report_late",
    "data_health_low",
    "ai_spend_over",
    "ai_spend_stopped",
    "parse_failed",
    "jobs_waiting",
]
PartStatus = Literal["ok", "unavailable"]
MissingReason = Literal["not_scored_yet", "file_unreadable", "still_checking"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class AlertParams(Strict):
    late_minutes: int | None = Field(default=None, ge=0)
    usual_at: str | None = Field(default=None, pattern=HHMM)
    last_arrived_at: datetime | None = None
    day: date | None = None
    score: int | None = Field(default=None, ge=0, le=100)
    threshold: int | None = Field(default=None, ge=0, le=100)
    spent: float | None = Field(default=None, ge=0)
    budget: float | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, pattern=r"^[A-Z]{3}$")
    resets_at: datetime | None = None
    job_count: int | None = Field(default=None, ge=1)
    oldest_waiting_at: datetime | None = None
    file_name: str | None = Field(default=None, min_length=1)
    load_id: UUID | None = None


class HealthAlert(Strict):
    kind: AlertKind
    severity: Literal["critical", "warning"]
    since: datetime
    params: AlertParams


class ReportArrival(Strict):
    source_id: UUID
    source_label: str = Field(min_length=1)
    usual_at: str | None = Field(pattern=HHMM)
    alert_after: str | None = Field(pattern=HHMM)
    last_arrived_at: datetime | None
    state: Literal["arrived", "expected", "late", "no_usual_time"]
    late_minutes: int | None = Field(ge=0)


class HealthDay(Strict):
    day: date
    score: int | None = Field(ge=0, le=100)
    missing_reason: MissingReason | None


class DataHealthTrend(Strict):
    threshold: int = Field(ge=0, le=100)
    latest_load_id: UUID | None
    days: list[HealthDay] = Field(max_length=14)


class AiSpend(Strict):
    day: date
    spent: float = Field(ge=0)
    budget: float | None = Field(ge=0)
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    state: Literal["within", "over", "stopped", "no_budget", "not_metered"]
    held_jobs: int = Field(ge=0)
    resets_at: datetime


class Meta(Strict):
    status: PartStatus
    checked_at: datetime
    trace_id: str | None = Field(min_length=1)


class MailboxPart(Meta):
    value: Mailbox | None


class ReportsPart(Meta):
    value: list[ReportArrival] | None


class QueuePart(Meta):
    value: JobsSummary | None


class DataHealthPart(Meta):
    value: DataHealthTrend | None


class AiSpendPart(Meta):
    value: AiSpend | None


class ServiceHealth(Strict):
    generated_at: datetime
    alerts: list[HealthAlert]
    mailbox: MailboxPart
    reports: ReportsPart
    queue: QueuePart
    data_health: DataHealthPart
    ai_spend: AiSpendPart


# The contract's ServiceHealth: each part with its status, time checked and trace ID, plus the alerts.
