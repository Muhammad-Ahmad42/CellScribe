from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.delivery.reports.schemas import Period, Strict
from cellscribe.modules.delivery.shared import PersonRef, WithheldAction

PackState = Literal["generating", "draft", "waiting", "sent", "rejected", "expired", "failed"]
Hash = r"^sha256:[0-9a-f]{64}$"


class PackRow(Strict):
    id: UUID
    label: str = Field(min_length=1)
    period: Period
    state: PackState
    built_at: datetime | None


class PackPage(Strict):
    data: list[PackRow]
    next_cursor: str | None
    default_pack_id: UUID | None
    stale: dict[str, Any] | None


class PackRecipient(Strict):
    kind: Literal["list", "person"]
    label: str = Field(min_length=1)
    count: int | None


class KpiRef(Strict):
    code: str
    name: str
    unit: str
    better: Literal["higher", "lower"]


class PackKpi(Strict):
    slot: int = Field(ge=1)
    kpi: KpiRef
    threshold: float
    result: float | None
    gap: float | None
    status: Literal["meets", "below", "not_enough_data"]
    reason: str | None


class ReportApproval(Strict):
    id: UUID
    status: Literal["pending", "decided", "expired"]
    decision: Literal["approved", "edited", "rejected"] | None
    requested_at: datetime
    waiting_for_you: bool
    decided_by: PersonRef | None
    decided_at: datetime | None
    reason_label: str | None
    allowed_actions: list[Literal["approve", "reject"]]


class CoverNote(Strict):
    id: UUID
    body: list[dict[str, str]]
    written_by: dict[str, Any]
    written_at: datetime
    number_check: dict[str, Any]
    data_used: list[str]
    not_checked: list[str]
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit"]]
    withheld_actions: list[WithheldAction]


class CompliancePack(Strict):
    id: UUID
    label: str = Field(min_length=1)
    period: Period
    built_at: datetime | None
    sent_at: datetime | None
    table_count: int = Field(ge=0)
    state: PackState
    recipients: list[PackRecipient]
    approver_label: str | None
    approval: ReportApproval | None
    content_hash: str = Field(pattern=Hash)
    kpis: list[PackKpi]
    cover_note: CoverNote | None
    partial: dict[str, Any] | None
    stale: dict[str, Any] | None
    trace_id: str | None
    allowed_actions: list[Literal["submit", "approve", "reject"]]
    withheld_actions: list[WithheldAction]


class PackCell(Strict):
    rank: int = Field(ge=1)
    cell: dict[str, Any]
    value: float | None
    missing_reason: dict[str, Any] | None
    drag: float = Field(ge=0)


class PackCellPage(Strict):
    data: list[PackCell]
    next_cursor: str | None
    total: int = Field(ge=0)
    kpi_slot: int = Field(ge=1)


class PackApprovalRequest(Strict):
    content_hash: str = Field(pattern=Hash, max_length=71)


class CoverNoteUpdate(Strict):
    text: str = Field(min_length=1, max_length=4000)


# The packs' models of the contract: the pack, its page and cells, its cover note and its two requests.
