from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Type = Literal[
    "note",
    "reply",
    "complaint_reply",
    "report",
    "recipient_list_change",
    "external_reply",
    "compliance_pack",
    "ticket",
    "change_draft",
]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class WithheldAction(Strict):
    action: str
    code: Literal[
        "missing_capability", "assigned_elsewhere", "superseded", "figure_held", "author_cannot_approve"
    ]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class NumberCheckSummary(Strict):
    matched: int = Field(ge=0)
    total: int = Field(ge=0)
    held_back: int = Field(ge=0)


class Target(Strict):
    nav_id: str = Field(min_length=1)
    params: dict[str, str]


class Approval(Strict):
    id: UUID
    subject_type: Type
    title: str = Field(min_length=1)
    label: str = Field(min_length=1)
    severity: Literal["critical", "major", "minor"] | None
    number_check: NumberCheckSummary | None
    detail: str | None
    built_at: datetime | None
    requested_at: datetime
    why: str = Field(min_length=1)
    approver_label: str = Field(min_length=1)
    allowed_actions: list[Literal["approve", "reject"]]
    withheld_actions: list[WithheldAction]
    target: Target
    content_hash: str = Field(min_length=1)
    status: Literal["pending", "decided", "expired"]
    decision: Literal["approved", "edited", "rejected"] | None
    decided_by: PersonRef | None
    decided_at: datetime | None
    reason_label: str | None
    sent_at: datetime | None


class ApprovalPage(Strict):
    data: list[Approval]
    next_cursor: str | None
    checked_at: datetime


class Count(Strict):
    count: int = Field(ge=0)


class TypeCount(Strict):
    subject_type: Type
    count: int = Field(ge=0)


class ApprovalsSummary(Strict):
    waiting_for_you: int
    waiting_for_others: int
    decided_today: int
    by_type: list[TypeCount]
    checked_at: datetime


class DecisionBody(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision: Literal["approved", "rejected"]
    content_hash: str = Field(min_length=1)
    reason_code: str | None = None
    note: str | None = Field(default=None, max_length=500)


class ReasonItem(Strict):
    code: str
    chip: str
    short: str


class ReasonGroup(Strict):
    subject_type: Type
    reasons: list[ReasonItem]


class ApprovalReasons(Strict):
    data: list[ReasonGroup]


class RuleRow(Strict):
    subject_type: Type
    label: str
    approver_label: str | None


class ApprovalRules(Strict):
    autonomy: Literal["observe", "advise", "act_with_approval"]
    rules: list[RuleRow]


# The approval read and write models of the contract: an approval, its page, counts, reasons and rules.
