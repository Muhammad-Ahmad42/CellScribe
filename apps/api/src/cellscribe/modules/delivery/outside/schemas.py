from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.delivery.reports.schemas import Strict


class OutgoingRecipient(Strict):
    label: str = Field(min_length=1)
    address: str | None
    list_id: UUID | None
    member_count: int | None = Field(ge=0)
    external: bool


class OutgoingBody(Strict):
    html: str = Field(min_length=1)
    text: str = Field(min_length=1)


class OutgoingFile(Strict):
    name: str = Field(min_length=1)
    size_bytes: int = Field(ge=0)
    media_type: str = Field(min_length=1)


class OutgoingCheck(Strict):
    matched: int = Field(ge=0)
    total: int = Field(ge=0)


class OutgoingMessage(Strict):
    approval_id: UUID
    subject_type: Literal["external_reply", "compliance_pack"]
    to: list[OutgoingRecipient] = Field(min_length=1)
    cc: list[OutgoingRecipient]
    subject: str = Field(min_length=1)
    body: OutgoingBody
    attachments: list[OutgoingFile]
    number_check: OutgoingCheck
    content_hash: str = Field(pattern=r"^sha256:[0-9a-f]{64}$")


# The outgoing message of the contract: who gets it, what it says, what it carries and its hash.
