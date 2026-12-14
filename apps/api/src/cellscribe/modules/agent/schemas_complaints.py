from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.agent.schemas import Strict

State = Literal["checking", "needs_reply", "waiting_for_approval", "returned", "sent", "failed"]
Step = Literal["matching_place", "checking_cells", "writing_draft", "checking_figures"]
Verdict = Literal["degraded", "outage_restored", "normal", "not_enough_data", "not_matched"]


class ComplaintItem(Strict):
    id: UUID
    email_id: UUID
    label: str = Field(min_length=1)
    state: State
    step: Step | None
    received_at: datetime
    forwarded_by: dict[str, object]
    assignee: dict[str, object] | None
    verdict: Verdict | None
    allowed_actions: list[Literal["reply", "send_for_approval"]]
    withheld_actions: list[dict[str, object]]


class ComplaintPage(Strict):
    scope: Literal["assigned", "all"]
    total: int = Field(ge=0)
    approver_label: str = Field(min_length=1)
    rule_label: str = Field(min_length=1)
    data: list[ComplaintItem]
    next_cursor: str | None
    stale: dict[str, object] | None


class Complaint(ComplaintItem):
    message: dict[str, object]
    type_confidence_pct: int = Field(ge=0, le=100)
    place: dict[str, object]
    window: dict[str, object]
    coverage: dict[str, object]
    cells: list[dict[str, object]]
    outage_check: dict[str, object]
    findings: dict[str, object]
    draft: dict[str, object] | None
    approval: dict[str, object] | None
    steps: list[dict[str, object]]
    sent_at: datetime | None
    partial: dict[str, object] | None
    stale: dict[str, object] | None


class ComplaintApprovalRequest(Strict):
    content_hash: str = Field(pattern=r"^sha256:[0-9a-f]{64}$", max_length=71)


class ComplaintApproval(Strict):
    id: UUID
    status: Literal["pending", "decided", "expired"]
    requested_at: datetime
    requested_by: dict[str, object] | None
    decided_by: dict[str, object] | None
    decided_at: datetime | None
    decision: Literal["approved", "edited", "rejected"] | None
    reason_label: str | None
    allowed_actions: list[Literal["approve", "reject"]]


# The complaint routes' bodies, as the contract names them: a list item, a page, one complaint, a request.
