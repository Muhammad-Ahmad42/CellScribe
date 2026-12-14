from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.workflow.schemas import PersonRef, Strict, Target

Kind = Literal["input_file", "step", "rules_and_models", "prompt_and_output", "approval", "admin", "support"]


class Actor(Strict):
    kind: Literal["person", "agent", "system", "support"]
    id: UUID | None
    label: str = Field(min_length=1)
    team_label: str | None


class AuditTarget(Strict):
    label: str = Field(min_length=1)
    nav: Target | None


class AuditEntry(Strict):
    id: UUID
    at: datetime
    label: str = Field(min_length=1)
    seq: int = Field(ge=1)
    actor: Actor
    kind: Kind
    target: AuditTarget | None


class AuditEntryPage(Strict):
    data: list[AuditEntry]
    total: int = Field(ge=0)
    next_cursor: str | None
    actor_label: str | None


class DetailRow(Strict):
    label: str
    value: str
    format: Literal["text", "number", "time", "code", "hash"]


class AuditEventDetail(Strict):
    seq: int = Field(ge=1)
    at: datetime
    actor: Actor
    label: str
    kind: Kind
    target: AuditTarget | None
    detail_rows: list[DetailRow]
    versions: None
    hashes: None
    text: None
    prev_hash: str = Field(pattern="^[0-9a-f]{64}$")
    hash: str = Field(pattern="^[0-9a-f]{64}$")
    org_ref: bool


class ChainCheck(Strict):
    at: datetime
    by: PersonRef | None
    result: Literal["unbroken", "broken"]
    events_checked: int = Field(ge=0)
    broken_at_seq: int | None


class CheckFailure(Strict):
    at: datetime
    trace_id: str


class AuditChain(Strict):
    first_seq: int | None
    last_seq: int | None
    retention_years: int
    prompt_retention_days: int
    archived_years: list[int]
    last_check: ChainCheck | None
    check_running: bool
    last_failure: CheckFailure | None
    allowed_actions: list[Literal["verify"]]
    withheld_actions: list[dict[str, object]]


class Filters(Strict):
    actor: str | None = None
    kind: str | None = None
    since: date | None = None
    until: date | None = None


# The audit read models of J14 and F3: an entry and its page, one event in full, and the chain's summary.
