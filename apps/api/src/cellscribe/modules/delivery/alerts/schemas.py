from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.delivery.shared import Option, PersonRef, Strict, WithheldAction

Direction = Literal["below", "above"]


class RuleCreate(Strict):
    group_id: UUID
    slot: int = Field(ge=1)
    operator: Direction
    threshold: float = Field(ge=0, allow_inf_nan=False)
    recipient_list_id: UUID


class RuleUpdate(Strict):
    group_id: UUID | None = None
    slot: int | None = Field(default=None, ge=1)
    operator: Direction | None = None
    threshold: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    recipient_list_id: UUID | None = None


class RuleKpi(Strict):
    slot: int = Field(ge=1)
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)


class Rule(Strict):
    id: UUID
    group: Option
    kpi: RuleKpi
    operator: Direction
    threshold: float
    recipient_list: Option
    last_fired_at: datetime | None
    paused_at: datetime | None
    paused_by: PersonRef | None
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit", "pause", "resume"]]
    withheld_actions: list[WithheldAction]


class RulePage(Strict):
    data: list[Rule]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    withheld_actions: list[WithheldAction]


# The contract's alert rule models: create and update bodies, the rule and its page.
