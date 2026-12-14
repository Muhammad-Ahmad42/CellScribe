from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.normalisation.settings_schemas import Strict, WithheldAction

Better = Literal["higher", "lower"]
Aggregation = Literal["ratio", "sum", "mean", "max", "min", "availability"]
GroupKind = Literal["region", "cluster", "vendor", "custom"]
CODE = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"


class Kpi(Strict):
    slot: int = Field(ge=1)
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    better: Better


class KpiPage(Strict):
    data: list[Kpi]
    next_cursor: str | None = Field(min_length=1)


class KpiSetting(Kpi):
    agg: Aggregation
    weight_slot: int | None = Field(ge=1)
    has_counters: bool
    target: float | None
    alarm_at: float | None
    version: int = Field(ge=1)


class KpiSettingPage(Strict):
    data: list[KpiSetting]
    next_cursor: str | None = Field(min_length=1)
    withheld_actions: list[WithheldAction]


class KpiSettingUpdate(Strict):
    target: float | None = Field(default=None, allow_inf_nan=False)
    alarm_at: float | None = Field(default=None, allow_inf_nan=False)
    better: Better | None = None
    agg: Aggregation | None = None
    weight_slot: int | None = Field(default=None, ge=1)


class Group(Strict):
    id: UUID
    kind: GroupKind
    name: str = Field(min_length=1)
    cell_count: int = Field(ge=0)


class GroupPage(Strict):
    data: list[Group]
    next_cursor: str | None = Field(min_length=1)


# The contract's catalogue models: KPIs, their settings and update, and the cell groups.
