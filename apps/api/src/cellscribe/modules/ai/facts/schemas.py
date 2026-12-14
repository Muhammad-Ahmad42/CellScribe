from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

FILE_ROWS = 25


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class FactKpi(Strict):
    code: str
    name: str
    unit: str
    agg: Literal["ratio", "sum", "mean", "max", "min", "availability"]
    numerator_label: str | None
    denominator_label: str | None
    weight_kpi_name: str | None
    approximate: bool


class Named(Strict):
    id: int
    name: str


class FactScope(Strict):
    cells: list[Named]
    cell_count: int
    group: None = None
    episode: None = None
    site: str | None


class FactPeriod(Strict):
    grain: Literal["day"]
    from_: datetime = Field(serialization_alias="from")
    to: datetime


class FactBaseline(Strict):
    window_days: int
    days_used: int
    window_end: date
    p10: float
    p90: float


class FactFile(Strict):
    name: str
    sha256: str
    received_at: datetime
    via: Literal["mailbox", "upload"]
    uploaded_by_name: str | None
    mailbox_name: str | None
    message_id: str | None
    retained_until: datetime | None
    removed_at: datetime | None


class FactLoad(Strict):
    id: UUID
    state: Literal["current", "superseded"]
    loaded_at: datetime
    superseded_by: UUID | None
    file: FactFile


class FactPacket(Strict):
    id: UUID
    sha256: str
    created_at: datetime


class FactColumn(Strict):
    key: str
    unit: str | None
    numeric: bool


class FactRow(Strict):
    file_row: int
    load_id: UUID
    values: dict[str, float | str | None]
    missing: dict[str, str]
    marks: list[str]


class FactRowPage(Strict):
    columns: list[FactColumn]
    data: list[FactRow]
    total: int
    next_cursor: str | None
    removed_at: datetime | None
    kept_for_days: int | None


class Fact(Strict):
    id: str
    kind: str
    value: float | None
    unit: str | None
    missing_reason: None = None
    kpi: FactKpi | None
    calculation: None = None
    scope: FactScope
    period: FactPeriod
    coverage: None = None
    baseline: FactBaseline | None
    alarm: None = None
    change: None = None
    loads: list[FactLoad]
    rows: FactRowPage
    packet: FactPacket | None


# The response models of getFact and listFactRows, matching the contract's fact schemas.
