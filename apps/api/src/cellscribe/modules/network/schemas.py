from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.network.common import Filter, GroupRef, KpiRef, Strict

CellState = Literal["critical", "major", "minor", "normal", "no_data"]
Gap = Literal["no_data", "outage", "no_normal_yet"]


class BandList(Strict):
    data: list[str]


class HealthDay(Strict):
    day: date
    level: int | None = Field(ge=0, le=3)
    critical: bool


class HealthGroup(Strict):
    id: UUID
    name: str = Field(min_length=1)
    days: list[HealthDay]


class NetworkHealth(Strict):
    checked_at: datetime
    from_: date = Field(alias="from")
    to: date
    groups: list[HealthGroup]


class Worst(Strict):
    kpi: KpiRef
    value: float | None
    normal: float | None


class NormalDays(Strict):
    have: int = Field(ge=0)
    needed: int = Field(ge=1)


class Square(Strict):
    day: date
    level: int | None = Field(ge=0, le=3)
    critical: bool
    gap: Gap | None
    normal_days: NormalDays | None
    below: int | None = Field(ge=0)
    total: int | None = Field(ge=0)
    worst: Worst | None


class GroupRow(Strict):
    kind: Literal["group"] = "group"
    id: UUID
    name: str = Field(min_length=1)
    cell_count: int = Field(ge=0)
    squares: list[Square]


class CellRow(Strict):
    kind: Literal["cell"] = "cell"
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    squares: list[Square]


class HeatmapPage(Strict):
    data: list[GroupRow | CellRow]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    from_: date | None = Field(alias="from")
    to: date | None
    days: list[date]
    group: GroupRef | None
    ignored_filters: list[Filter]
    partial: None = None
    stale: None = None


class SiteCell(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    band: str | None
    azimuth_deg: int | None = Field(ge=0, le=359)
    state: CellState
    top_issue_id: UUID | None


class NetworkSite(Strict):
    id: UUID
    code: str = Field(min_length=1)
    lat: float | None
    lon: float | None
    state: CellState
    cell_count: int = Field(ge=0)
    cells: list[SiteCell]


class SitePage(Strict):
    data: list[NetworkSite]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    day: date | None
    without_coordinates: int = Field(ge=0)
    group: GroupRef | None
    ignored_filters: list[Filter]
    partial: None = None
    stale: None = None


# The network schemas: bands, the health card, the heatmap's rows and squares, and the map's sites.
