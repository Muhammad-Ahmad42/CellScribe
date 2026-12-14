from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.field.phone.schemas_upload import Rat, Strict

TestName = Literal["download", "upload", "latency", "web"]
StopReason = Literal["signal_lost", "no_connection", "server_unreachable", "stopped_by_you", "timed_out"]


class SampleServing(Strict):
    cell_identity: str | None = Field(pattern=r"^[0-9]{1,20}$", max_length=20)
    pci: int | None = Field(ge=0, le=1007)
    band: str | None = Field(min_length=1, max_length=16)
    arfcn: int | None = Field(ge=0)
    tac: int | None = Field(ge=0)
    rsrp_dbm: float | None
    rsrq_db: float | None
    sinr_db: float | None
    csi_rsrp_dbm: float | None
    csi_rsrq_db: float | None
    csi_sinr_db: float | None
    cqi: int | None = Field(ge=0, le=15)
    timing_advance: int | None = Field(ge=0)


class SampleNeighbour(Strict):
    rat: Rat
    pci: int | None = Field(ge=0, le=1007)
    band: str | None = Field(min_length=1, max_length=16)
    arfcn: int | None = Field(ge=0)
    rsrp_dbm: float | None
    rsrq_db: float | None


class RadioSample(Strict):
    id: UUID
    taken_at: datetime
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)
    accuracy_m: float | None = Field(ge=0)
    speed_mps: float | None = Field(ge=0)
    point_id: UUID | None
    rat: Rat | None
    mode: Literal["sa", "nsa", "lte", "unknown"]
    serving: SampleServing | None
    neighbours: list[SampleNeighbour] = Field(max_length=32)


class SessionSamplesBatch(Strict):
    batch_id: UUID
    samples: list[RadioSample] = Field(min_length=1, max_length=200)


class ResultUpload(Strict):
    id: UUID
    point_id: UUID | None
    cycle: int = Field(ge=1)
    test: TestName
    started_at: datetime
    ended_at: datetime
    value: float | None = Field(ge=0)
    unit: Literal["Mbps", "ms", "s"]
    jitter_ms: float | None = Field(ge=0)
    state: Literal["done", "stopped"]
    stop_reason: StopReason | None
    server_id: str | None = Field(min_length=1, max_length=80)
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)
    replaced_by: UUID | None


class SessionResultsBatch(Strict):
    batch_id: UUID
    results: list[ResultUpload] = Field(min_length=1, max_length=200)


# The phone's two upload batches: radio samples and test results, up to 200 each.
