from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import ConfigDict, Field

from cellscribe.modules.manager.schemas import Meta, MissingReason, PartialMark, StaleMark, Strict

EmailType = Literal[
    "kpi_report",
    "analysis_request",
    "complaint",
    "alarm_notice",
    "change_completed",
    "management_request",
    "unknown",
]
Period = Literal["7d", "14d", "30d"]


class TypeCount(Strict):
    email_type: EmailType
    count: int = Field(ge=0)
    sent_on_its_own: int = Field(ge=0)
    approved_then_sent: int = Field(ge=0)


class EmailCounts(Strict):
    total: int = Field(ge=0)
    by_type: list[TypeCount] = Field(max_length=7)


class ReplyCounts(Strict):
    total: int = Field(ge=0)
    sent_on_its_own: int = Field(ge=0)
    approved_then_sent: int = Field(ge=0)
    waiting: int = Field(ge=0)


class LateReport(Strict):
    report_id: UUID
    title: str = Field(min_length=1)
    due_at: datetime
    sent_at: datetime


class ReportCounts(Strict):
    total: int = Field(ge=0)
    on_time: int = Field(ge=0)
    late: int = Field(ge=0)
    not_delivered: int = Field(ge=0)
    late_reports: list[LateReport]


class DayScore(Strict):
    day: date
    score: int | None = Field(ge=0, le=100)
    missing_reason: MissingReason | None


class EmailsPart(Meta):
    value: EmailCounts | None


class RepliesPart(Meta):
    value: ReplyCounts | None


class ReportsPart(Meta):
    value: ReportCounts | None


class DataHealthPart(Meta):
    value: list[DayScore] | None


class Operations(Strict):
    model_config = ConfigDict(frozen=True, extra="forbid", populate_by_name=True)

    period: Period
    from_: date = Field(alias="from")
    to: date
    days_in_period: int = Field(ge=1)
    days_with_data: int = Field(ge=0)
    emails: EmailsPart
    replies: RepliesPart
    reports: ReportsPart
    data_health: DataHealthPart
    partial: PartialMark | None
    stale: StaleMark | None
    checked_at: datetime


# The contract's Operations: H3's emails, replies, reports and data health over a period, one status each.
