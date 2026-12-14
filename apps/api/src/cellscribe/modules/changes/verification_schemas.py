from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.changes.common import (
    CODE,
    Acceptance,
    CellRef,
    JobRef,
    KpiRef,
    Strict,
    WithheldAction,
)
from cellscribe.modules.changes.schemas import Verdict

Result = Literal["improved", "held", "worse_within_tolerance", "worse_beyond_tolerance", "not_enough_data"]


class TimeRange(Strict):
    from_: datetime = Field(alias="from")
    to: datetime


class Confidence(Strict):
    pct: int = Field(ge=0, le=100)
    word: str = Field(min_length=1)
    basis: str | None = Field(min_length=1)


class Samples(Strict):
    before: int = Field(ge=0)
    after: int = Field(ge=0)
    unit: Literal["attempts", "hours"]


class VerificationKpi(Strict):
    kpi: KpiRef
    kind: Literal["rate", "level"]
    role: Literal["target", "guard"]
    before: float | None
    after: float | None
    difference: float | None
    difference_unit: str = Field(min_length=1)
    test: Literal["two_proportion", "mann_whitney"]
    p_value: float | None = Field(ge=0, le=1)
    samples: Samples
    result: Result


class VerificationCell(Strict):
    cell: CellRef
    kpi_code: str = Field(pattern=CODE)
    before: float | None
    after: float | None
    difference: float | None
    result: Result


class SeriesPoint(Strict):
    period_start: datetime
    value: float | None
    window: Literal["before", "after"]


class VerificationSeries(Strict):
    kpi_code: str = Field(pattern=CODE)
    before_average: float | None
    points: list[SeriesPoint]


class VerificationCounts(Strict):
    kpis: int = Field(ge=0)
    kpis_not_enough_data: int = Field(ge=0)
    guards: int = Field(ge=0)
    guards_within_tolerance: int = Field(ge=0)
    guards_beyond_tolerance: int = Field(ge=0)


class Missing(Strict):
    missing_hours: int = Field(ge=1)


class Computed(Strict):
    before_range: TimeRange
    after_range: TimeRange
    confidence: Confidence | None
    kpis: list[VerificationKpi]
    cells: list[VerificationCell]
    series: list[VerificationSeries]
    counts: VerificationCounts
    partial: Missing | None


class Verification(Computed):
    id: UUID
    change_id: UUID
    verdict: Verdict
    decided_at: datetime
    latest: bool
    field_result: None = None
    accepted: Acceptance | None
    allowed_actions: list[Literal["accept", "rerun"]]
    withheld_actions: list[WithheldAction]
    version: int = Field(ge=1)


class VerificationRerunAccepted(Strict):
    change_id: UUID
    job: JobRef


# The verification schemas: the computed part kept with each verdict, and the verdict as D10 reads it.
