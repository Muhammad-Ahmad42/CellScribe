from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import ConfigDict, Field

from cellscribe.modules.delivery.shared import PersonRef, Strict, WithheldAction

Audience = Literal["internal", "external"]
ChangeState = Literal["pending", "applied", "rejected", "expired", "withdrawn"]
ChangeAction = Literal["approve", "reject", "withdraw"]


class MemberInput(Strict):
    address: str = Field(max_length=254)
    name: str | None = Field(min_length=1, max_length=80)


class ListCreate(Strict):
    name: str = Field(min_length=2, max_length=80)
    audience: Audience
    members: list[MemberInput] = Field(min_length=1, max_length=200)


class ChangeCreate(Strict):
    rename: str | None = Field(min_length=2, max_length=80)
    adds: list[MemberInput] = Field(max_length=200)
    removes: list[str] = Field(max_length=200)


class Rename(Strict):
    model_config = ConfigDict(extra="forbid", populate_by_name=True, serialize_by_alias=True)

    from_: str = Field(alias="from", min_length=1)
    to: str = Field(min_length=2, max_length=80)


class ChangeApproval(Strict):
    id: UUID
    status: Literal["pending", "decided", "expired"]
    decided_by: PersonRef | None
    decided_at: datetime | None
    reason_label: str | None
    approver_count: int = Field(ge=0)


class Change(Strict):
    id: UUID
    list_id: UUID
    list_name: str = Field(min_length=1)
    state: ChangeState
    base_version: int = Field(ge=1)
    rename: Rename | None
    adds: list[MemberInput]
    removes: list[str]
    proposed_by: PersonRef
    requested_at: datetime
    closed_at: datetime | None
    content_hash: str
    approval: ChangeApproval
    allowed_actions: list[ChangeAction]
    withheld_actions: list[WithheldAction]


class PendingChange(Strict):
    id: UUID
    approval_id: UUID
    proposed_by: PersonRef
    requested_at: datetime
    allowed_actions: list[ChangeAction]


class LastChange(Strict):
    applied_at: datetime
    proposed_by: PersonRef
    approved_by: PersonRef


class ListUse(Strict):
    kind: Literal["schedule", "alert_rule", "daily_reply"]
    id: UUID | None
    label: str = Field(min_length=1)


class ListBase(Strict):
    id: UUID
    name: str = Field(min_length=1)
    audience: Audience
    status: Literal["approved", "waiting_for_approval"]
    member_count: int = Field(ge=0)
    used_by: list[ListUse]
    last_change: LastChange | None
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit"]]
    withheld_actions: list[WithheldAction]


class ListRow(ListBase):
    pending_change: PendingChange | None


class ListDetail(ListBase):
    change: Change | None


class ListPage(Strict):
    data: list[ListRow]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    withheld_actions: list[WithheldAction]


class Member(Strict):
    address: str
    name: str | None
    added_at: datetime
    opted_out: bool


class MemberPage(Strict):
    data: list[Member]
    next_cursor: str | None = Field(min_length=1)


# The contract's recipient-list models: rows, detail, changes, members and the two writes.
