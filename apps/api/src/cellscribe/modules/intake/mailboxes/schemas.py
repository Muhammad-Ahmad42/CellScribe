from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

MailboxKind = Literal["routing", "graph", "gmail", "imap"]
MailboxState = Literal["connected", "paused", "disconnected"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Mailbox(Strict):
    id: UUID
    address: str = Field(min_length=3, max_length=254)
    kind: MailboxKind
    state: MailboxState
    state_since: datetime
    last_received_at: datetime | None


class MailboxPage(Strict):
    data: list[Mailbox]
    next_cursor: str | None = Field(min_length=1)


# The contract's Mailbox and MailboxPage: a connected mailbox's address, kind, state and last email.
