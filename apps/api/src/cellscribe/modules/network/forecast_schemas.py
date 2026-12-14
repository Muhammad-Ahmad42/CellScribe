from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.network.common import CODE, GroupRef, Strict, WithheldAction

Reason = Literal["not_near_limit", "not_enough_history", "no_recent_data"]
Congestion = Literal["normal", "busy", "congested"]


class Point(Strict):
    period_start: date
    value: float | None


class ForecastCell(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    site: str = Field(min_length=1)
    band: str | None
    groups: list[GroupRef]


class ForecastKpi(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    direction: Literal["rising", "falling"]


class Trend(Strict):
    grain: Literal["day", "week"]
    points: list[Point]


class NextHour(Strict):
    now: Congestion
    next: Congestion
    hour_start: datetime


class Forecast(Strict):
    cell: ForecastCell
    kpi: ForecastKpi
    weeks_to_congestion: float | None = Field(ge=0)
    congestion_on: date | None
    reason: Reason | None
    last_data_on: date | None
    now: float | None
    limit: float | None
    change_per_week: float | None
    trend: Trend
    projection: list[Point]
    next_hour: NextHour | None


class Missing(Strict):
    missing_cells: int = Field(ge=1)


class ForecastPage(Strict):
    data: list[Forecast]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    as_of_day: date | None
    granularity: Literal["hourly", "daily"]
    latest_load_id: UUID | None
    group: GroupRef | None
    stale: None = None
    partial: Missing | None
    withheld_actions: list[WithheldAction]


# The forecast schemas: a cell's capacity outlook with its trend and projection, and a page of them.
