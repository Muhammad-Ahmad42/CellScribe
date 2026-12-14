from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Rat = Literal["NR", "LTE", "UMTS", "GSM"]
Version = r"^[0-9]+\.[0-9]+\.[0-9]+$"


class Strict(BaseModel):
    model_config = ConfigDict(extra="ignore")


class DeviceStamp(Strict):
    model: str = Field(min_length=1, max_length=80)
    os: str = Field(min_length=1, max_length=80)
    app_version: str = Field(pattern=Version, max_length=32)


class Battery(Strict):
    start_pct: int | None = Field(ge=0, le=100)
    end_pct: int | None = Field(ge=0, le=100)


class UploadPoint(Strict):
    id: UUID
    kind: Literal["planned", "marked"]
    number: int = Field(ge=1)
    label: str = Field(min_length=1, max_length=60)
    taken_at: datetime
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)
    accuracy_m: float | None = Field(ge=0)
    distance_m: float | None = Field(ge=0)


class Expected(Strict):
    samples: int = Field(ge=0, le=2000000)
    results: int = Field(ge=0, le=100000)


class FieldSessionCreate(Strict):
    id: UUID
    visit_id: UUID
    plan_id: UUID
    started_at: datetime
    ended_at: datetime
    device: DeviceStamp
    server: str | None = Field(min_length=1, max_length=120)
    battery: Battery
    nr_reporting: Literal["full", "anchor_only"]
    points: list[UploadPoint] = Field(max_length=500)
    expected: Expected


class UploadCount(BaseModel):
    expected: int
    received: int


class UploadStatus(BaseModel):
    id: UUID
    state: Literal["receiving", "complete"]
    samples: UploadCount
    results: UploadCount


class UploadAck(BaseModel):
    batch_id: UUID
    accepted: int
    duplicates: int
    upload: UploadStatus


# The phone's session create body and the answers that name what the server holds.
