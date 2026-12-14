from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.core.queue.schemas import JobRef
from cellscribe.modules.intake.people import PersonRef
from cellscribe.modules.intake.rules.shared import Strict, WithheldAction

HoldReason = Literal[
    "sender_not_allowed",
    "authentication_failed",
    "type_not_allowed",
    "too_large",
    "infected",
    "archive_limits",
    "sender_limit",
    "workspace_limit",
    "unknown_type",
    "scan_unavailable",
]
CheckResult = Literal["passed", "failed", "not_checked"]
AuthResult = Literal["pass", "fail", "softfail", "neutral", "none", "temperror", "permerror", "policy"]
Verdict = Literal["allowed", "type_not_allowed", "too_large", "infected", "archive_limits", "not_checked"]
HeldAt = Literal["gate", "sorting"]
Action = Literal["release", "delete", "allow_sender"]


class QuarantineSender(Strict):
    address: str
    display_name: str | None


class QuarantineItem(Strict):
    id: UUID
    from_: QuarantineSender = Field(serialization_alias="from")
    subject: str | None
    received_at: datetime
    held_at: HeldAt
    reasons: list[HoldReason]
    attachment_count: int = Field(ge=0)


class QuarantinePage(Strict):
    data: list[QuarantineItem]
    total: int = Field(ge=0)
    next_cursor: str | None


class QuarantineCheck(Strict):
    result: CheckResult


class AuthResults(Strict):
    spf: AuthResult
    dkim: AuthResult
    dmarc: AuthResult


class AuthenticationCheck(Strict):
    result: CheckResult
    results: AuthResults | None


class QuarantineChecks(Strict):
    allowlist: QuarantineCheck
    authentication: AuthenticationCheck
    attachments: QuarantineCheck
    rate_limit: QuarantineCheck


class QuarantineAttachment(Strict):
    name: str
    media_type: str
    size_bytes: int = Field(ge=0)
    verdict: Verdict
    threat_name: str | None


class QuarantinedEmail(Strict):
    id: UUID
    from_: QuarantineSender = Field(serialization_alias="from")
    subject: str | None
    received_at: datetime
    held_at: HeldAt
    reasons: list[HoldReason]
    attachment_count: int = Field(ge=0)
    checks: QuarantineChecks
    attachments: list[QuarantineAttachment]
    body_text: str | None = Field(max_length=20000)
    sender_allowed: bool
    status: Literal["held", "released"]
    released_by: PersonRef | None
    released_at: datetime | None
    allowed_actions: list[Action]
    withheld_actions: list[WithheldAction]


class QuarantineReleaseAccepted(Strict):
    email_id: UUID
    released_by: PersonRef
    released_at: datetime
    job: JobRef


class EmailRef(Strict):
    email_id: UUID


class AllowlistEntry(Strict):
    id: UUID
    pattern: str = Field(min_length=3, max_length=254)
    added_by: PersonRef
    added_at: datetime


# The held emails' models, as the contract's quarantine schemas give them; the sender is sent as "from".
