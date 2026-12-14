from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.agent.schemas import Strict
from cellscribe.modules.agent.schemas_emails import EmailType

Kind = Literal["reply", "complaint_reply", "external_reply"]


class Reply(Strict):
    id: UUID
    kind: Kind
    version: int = Field(ge=1)
    title: str = Field(min_length=1)
    thread_label: str = Field(min_length=1)
    email_type: EmailType
    type_confidence_pct: int = Field(ge=0, le=100)
    email_id: UUID
    care_agent: str | None
    message: dict[str, object]
    draft: dict[str, object]
    recipients: dict[str, object]
    approval: dict[str, object] | None
    delivery: dict[str, object]
    steps: list[dict[str, object]]
    figures: list[dict[str, object]]
    partial: dict[str, object] | None
    allowed_actions: list[Literal["approve", "reject", "edit"]]
    withheld_actions: list[dict[str, object]]


class ReplyUpdate(Strict):
    body: str = Field(min_length=1, max_length=16000)


class SentReply(Strict):
    id: UUID
    subject: str = Field(min_length=1)
    thread_subject: str
    kind: Kind
    recipients: list[dict[str, object]] = Field(min_length=1)
    release: Literal["on_its_own", "approved", "edited_and_approved"]
    approver: dict[str, object] | None
    sent_at: datetime
    email_id: UUID


class SentReplyPage(Strict):
    data: list[SentReply]
    next_cursor: str | None
    stale: dict[str, object] | None


# The reply routes' bodies, as the contract names them: one reply, its edit and the sent-reply list.
