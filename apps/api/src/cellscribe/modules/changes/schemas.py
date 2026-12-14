from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.modules.changes.common import (
    CODE,
    Acceptance,
    CellRef,
    JobRef,
    KpiRef,
    PersonRef,
    Strict,
    WithheldAction,
)

Status = Literal["planned", "done", "cancelled"]
VerdictState = Literal["waiting_for_window", "checking", "pass", "fail", "not_enough_data"]
Verdict = Literal["pass", "fail", "not_enough_data"]


class ChangeCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    summary: str = Field(min_length=1, max_length=200)
    cell_ids: list[int] = Field(min_length=1, max_length=500)
    status: Literal["done", "planned"]
    done_at: datetime | None
    planned_at: datetime | None
    window_days: int = Field(ge=1, le=30)
    rollback: str | None = Field(min_length=1, max_length=2000)
    ticket_ref: str | None = Field(min_length=1, max_length=60)
    target_kpi: str | None = Field(pattern=CODE, max_length=64)


class ChangeRow(Strict):
    id: UUID
    summary: str = Field(min_length=1, max_length=200)
    ticket_ref: str | None
    status: Status
    planned_at: datetime | None
    done_at: datetime | None
    window_days: int = Field(ge=1, le=30)
    after_window_end: datetime | None
    cell_count: int = Field(ge=1)
    cells: list[CellRef] = Field(max_length=10)
    target_kpi: KpiRef | None
    verdict_state: VerdictState | None
    accepted: Acceptance | None
    origin: Literal["email", "workspace"]
    email_id: UUID | None
    registered_by: PersonRef | None
    registered_at: datetime


class VerificationRef(Strict):
    id: UUID
    verdict: Verdict
    decided_at: datetime
    accepted: Acceptance | None


class ChangeRunning(Strict):
    job: JobRef
    step: str | None = Field(min_length=1)


class ChangeDetail(ChangeRow):
    cells: list[CellRef] = Field(min_length=1)
    rollback: str | None
    verifications: list[VerificationRef]
    running: ChangeRunning | None


class ChangeCounts(Strict):
    all: int = Field(ge=0)
    waiting: int = Field(ge=0)
    pass_: int = Field(ge=0, alias="pass")
    fail: int = Field(ge=0)
    not_enough_data: int = Field(ge=0)


class ChangePage(Strict):
    data: list[ChangeRow]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    counts: ChangeCounts
    allowed_actions: list[Literal["register"]]
    withheld_actions: list[WithheldAction]


# The change schemas: the register form, a change's row and detail, its verdict list and the page counts.
