from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.agent.schemas import Strict

EmailType = Literal[
    "kpi_report",
    "analysis_request",
    "complaint",
    "alarm_notice",
    "change_completed",
    "management_request",
    "unknown",
]
EmailState = Literal["processing", "sent", "waiting", "quarantined", "failed", "asked_sender", "handed_over"]
Autonomy = Literal["observe", "advise", "act_with_approval"]


class TypeCount(Strict):
    email_type: EmailType
    count: int = Field(ge=0)
    rule_label: str = Field(min_length=1)


class Outcomes(Strict):
    sent_on_its_own: int = Field(ge=0)
    waiting: int = Field(ge=0)
    quarantined: int = Field(ge=0)
    failed: int = Field(ge=0)


class EmailSummary(Strict):
    day: date
    total: int = Field(ge=0)
    by_type: list[TypeCount]
    outcomes: Outcomes
    oldest_waiting_since: datetime | None
    autonomy: Autonomy
    has_any_email: bool
    stale: dict[str, object] | None
    checked_at: datetime


class Sender(Strict):
    name: str | None
    address: str


class EmailListItem(Strict):
    id: UUID
    thread_id: UUID
    received_at: datetime
    sender: Sender
    subject: str
    email_type: EmailType
    confidence: dict[str, object] | None
    unclassified_reason: Literal["not_yet", "held_at_gate"] | None
    attachment_count: int = Field(ge=0)
    state: EmailState
    state_detail: dict[str, object]


class EmailPage(Strict):
    data: list[EmailListItem]
    next_cursor: str | None


class Email(Strict):
    id: UUID
    thread_id: UUID
    received_at: datetime
    sender: Sender
    subject: str
    body: dict[str, str] | None
    attachments: list[dict[str, object]]
    gate_checks: list[dict[str, object]]
    hold: dict[str, object] | None
    release: dict[str, object] | None
    run_id: UUID | None
    state: EmailState
    state_detail: dict[str, object]


# The email reads' bodies, as the contract names them: the day's summary, the list and one email.
