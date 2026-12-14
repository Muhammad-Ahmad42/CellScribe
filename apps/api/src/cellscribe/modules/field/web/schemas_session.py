from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.field.web.schemas_common import (
    CellRef,
    PersonRef,
    Phase,
    Rat,
    Strict,
    TestKind,
    TestPlan,
    Upload,
    VisitKind,
    Where,
    WithheldAction,
)

SEMVER = r"^[0-9]+\.[0-9]+\.[0-9]+$"


class SessionCell(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    band: str | None
    azimuth_deg: int | None = Field(ge=0, le=359)


class SessionSite(Strict):
    code: str = Field(min_length=1)
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)
    cells: list[SessionCell]


class SessionVisit(Strict):
    id: UUID
    day: date
    kind: VisitKind
    reason: str = Field(min_length=1)
    site: SessionSite


class SessionDevice(Strict):
    model: str = Field(min_length=1)
    os: str = Field(min_length=1)
    app_version: str = Field(pattern=SEMVER)


class SessionUploadStatus(Strict):
    state: Upload
    samples_received: int = Field(ge=0)
    results_received: int = Field(ge=0)
    last_received_at: datetime | None


class RadioReading(Strict):
    cell: CellRef | None
    rat: Rat
    pci: int | None = Field(ge=0, le=1007)
    band: str | None
    rsrp_dbm: float | None
    rsrq_db: float | None
    sinr_db: float | None


class SessionPoint(Strict):
    id: UUID
    number: int = Field(ge=1)
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)
    accuracy_m: float | None = Field(ge=0)
    at: datetime
    serving: RadioReading | None


class ResultFailure(Strict):
    code: Literal["did_not_finish", "no_connection"]
    text: str = Field(min_length=1)


class SessionResult(Strict):
    id: UUID
    point_id: UUID | None
    test: TestKind
    value: float | None = Field(ge=0)
    unit: Literal["Mbps", "ms", "s"]
    jitter_ms: float | None = Field(ge=0)
    at: datetime
    lat: float | None
    lon: float | None
    failure: ResultFailure | None


class SessionRoute(Strict):
    distance_m: int = Field(ge=0)
    sample_count: int = Field(ge=0)


class FieldSession(Strict):
    id: UUID
    started_at: datetime
    ended_at: datetime | None
    test_plan: TestPlan
    where: Where
    phase: Phase
    visit: SessionVisit
    recorded_by: PersonRef
    device: SessionDevice
    upload: SessionUploadStatus
    points: list[SessionPoint]
    results: list[SessionResult]
    nr_reporting: Literal["full", "anchor_only"]
    route: SessionRoute | None
    validation: dict[str, object] | None
    allowed_actions: list[Literal["export"]]
    withheld_actions: list[WithheldAction]


class SessionSample(Strict):
    at: datetime
    lat: float | None = Field(ge=-90, le=90)
    lon: float | None = Field(ge=-180, le=180)
    serving: RadioReading


class SessionSamplePage(Strict):
    data: list[SessionSample]
    next_cursor: str | None
    total: int = Field(ge=0)


class LineString(Strict):
    type: Literal["LineString"]
    coordinates: list[list[float]] = Field(max_length=2000)


class SessionTrack(Strict):
    session_id: UUID
    distance_m: int = Field(ge=0)
    sample_count: int = Field(ge=0)
    line: LineString
    times: list[datetime] = Field(max_length=2000)


# The K14 contract models: one field session with its places, results and upload state, readings, and track.
