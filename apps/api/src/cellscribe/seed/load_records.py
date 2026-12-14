from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class Record(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Kpi(Record):
    workspace: UUID
    slot: int
    code: str
    name: str
    unit: str
    better: Literal["higher", "lower"]
    agg: Literal["ratio", "sum", "mean", "max", "min", "availability"]
    weight_slot: int | None
    alarm_at: float | None


class Group(Record):
    id: UUID
    workspace: UUID
    kind: Literal["region", "cluster", "vendor", "custom"]
    name: str


class Source(Record):
    id: UUID
    workspace: UUID
    kind: Literal["upload"]
    name: str
    created_at: datetime


class MapColumn(Record):
    header: str
    kind: str | None
    slot: int | None


class ColumnMap(Record):
    id: UUID
    workspace: UUID
    source: UUID
    version: int
    vendor_pack: str | None
    columns: list[MapColumn]
    saved_at: datetime


class Upload(Record):
    id: UUID
    workspace: UUID
    source: UUID
    name: str
    media_type: str
    size_bytes: int
    sha256: str
    state: Literal["received", "checking", "loaded", "failed"]
    failure_code: Literal["attempts_exhausted"] | None
    failure_trace: str | None
    job_id: int | None
    received_at: datetime


class Load(Record):
    id: UUID
    workspace: UUID
    file: UUID
    source: UUID
    column_map: UUID
    state: Literal["checking", "loaded", "failed"]
    failure_code: Literal["attempts_exhausted"] | None
    first_day: date | None
    last_day: date | None
    rows_read: int | None
    rows_loaded: int | None
    rows_rejected: int | None
    cells_expected: int | None
    cells_reported: int | None
    health_score: int | None
    slots: list[int] | None
    slash_zero: int
    nil: int
    started_at: datetime
    finished_at: datetime | None


class Health(Record):
    workspace: UUID
    source: UUID
    day: date
    score: int
    expected: int
    reported: int
    usable: int
    computed_at: datetime


# The 5.2 records of the seed file as strict models: KPIs, groups, upload source, map, files, loads, health.
