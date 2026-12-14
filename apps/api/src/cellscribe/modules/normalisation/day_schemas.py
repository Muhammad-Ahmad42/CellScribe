from datetime import date, datetime
from uuid import UUID

from pydantic import Field

from cellscribe.modules.normalisation.load_schemas import (
    DayAction,
    LoadRun,
    LoadState,
    PartialMark,
    RunRef,
    StaleMark,
    Strict,
    WithheldAction,
)


class LoadSummary(Strict):
    id: UUID
    day: date
    state: LoadState
    arrived_at: datetime
    file_count: int = Field(ge=0)
    cell_count: int = Field(ge=0)
    health_score: int | None = Field(ge=0, le=100)
    run: LoadRun | None
    partial: PartialMark | None
    stale: StaleMark | None


class LoadPage(Strict):
    data: list[LoadSummary]
    next_cursor: str | None = Field(min_length=1)
    checked_at: datetime


class LoadDay(Strict):
    day: date
    file_count: int = Field(ge=1)
    cells_reported: int = Field(ge=0)
    cells_expected: int | None = Field(ge=0)
    health_score: int | None = Field(ge=0, le=100)
    run: RunRef | None


class LoadDayPage(Strict):
    data: list[LoadDay]
    next_cursor: str | None = Field(min_length=1)
    allowed_actions: list[DayAction]
    withheld_actions: list[WithheldAction]


class LoadCell(Strict):
    cell_id: int = Field(ge=1)
    name: str = Field(min_length=1)
    days_expected: int = Field(ge=0)
    days_reported: int = Field(ge=0)
    missing_days: int = Field(ge=0)
    outage_days: int = Field(ge=0)
    slash_zero: int = Field(ge=0)
    nil: int = Field(ge=0)


class LoadCellPage(Strict):
    data: list[LoadCell]
    next_cursor: str | None = Field(min_length=1)


# The day-keyed read models: day-level loads, load days and a load's cells with findings.
