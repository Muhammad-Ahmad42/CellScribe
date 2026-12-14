from datetime import date
from typing import Literal

from pydantic import Field

from cellscribe.modules.normalisation.load_schemas import Strict

MissingCodeName = Literal["zero_division", "nil", "blank", "not_a_number", "outage"]
CODE = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"


class MissingReasonOut(Strict):
    code: MissingCodeName
    text: str = Field(min_length=1)


class PointOut(Strict):
    day: date
    hour: int | None = Field(ge=0, le=23)
    value: float | None
    low: float | None
    high: float | None
    median: float | None
    missing_reason: MissingReasonOut | None


class CellSeries(Strict):
    cell_id: int = Field(ge=1)
    kpi_code: str = Field(pattern=CODE)
    unit: str = Field(min_length=1)
    grain: Literal["day", "hour"]
    points: list[PointOut]
    granularity: Literal["hourly", "daily"]
    baseline_window_days: int | None = Field(ge=1)
    days_loaded: int | None = Field(ge=0)


# The getCellSeries answer, as the contract's CellSeries gives it.
