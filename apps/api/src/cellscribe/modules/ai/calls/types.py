from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

Purpose = Literal["note", "summary", "classify", "extract", "plan", "draft", "answer"]
Outcome = Literal["ok", "error", "timeout"]
SpendState = Literal["within", "over", "stopped", "no_budget"]


@dataclass(frozen=True)
class CallRequest:
    purpose: Purpose
    holdable: bool
    packet_hash: str
    prompt_version: str
    system: str
    prompt: str
    schema: dict[str, Any]
    facts_packet_id: UUID | None = None
    note_id: UUID | None = None
    attempt: int = 1
    workspace_budget: Decimal | None = None
    agent_run_id: UUID | None = None


@dataclass(frozen=True)
class CallResult:
    output: str | None
    outcome: Outcome
    cost: Decimal
    cache_hit: bool
    error_code: str | None = None


@dataclass(frozen=True)
class SpendMeter:
    day: date
    spent: Decimal
    budget: Decimal | None
    currency: str
    state: SpendState
    resets_at: datetime
    held_jobs: int = 0
    passed_at: datetime | None = None


class BudgetHeldError(Exception):
    def __init__(self, resets_at: datetime) -> None:
        super().__init__("held_for_budget")
        self.resets_at = resets_at


class RateHeldError(BudgetHeldError):
    def __init__(self, resets_at: datetime) -> None:
        super().__init__(resets_at)
        self.args = ("held_for_rate_limit",)


class BudgetStoppedError(Exception):
    def __init__(self, resets_at: datetime) -> None:
        super().__init__("stopped_for_budget")
        self.resets_at = resets_at


# The metered call's request, result and spend meter, and the two budget refusals.
