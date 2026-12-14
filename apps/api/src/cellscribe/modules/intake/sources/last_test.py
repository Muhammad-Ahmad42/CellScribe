from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, ValidationError

TestState = Literal["running", "passed", "problems", "failed"]
TestStep = Literal["checking_file", "checking_columns", "reading_rows"]
TestReasonCode = Literal["no_cell_column", "no_date_column", "no_kpi_column", "file_unreadable"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class TestDays(Strict):
    first: date
    last: date


class TestReason(Strict):
    code: TestReasonCode
    text: str = Field(min_length=1)


class SourceTest(Strict):
    id: UUID
    draft: bool
    state: TestState
    step: TestStep | None
    started_at: datetime
    finished_at: datetime | None
    file_name: str = Field(min_length=1)
    columns_found: int | None = Field(ge=0)
    columns_mapped: int | None = Field(ge=0)
    rows_read: int | None = Field(ge=0)
    rows_rejected: int | None = Field(ge=0)
    cells: int | None = Field(ge=0)
    days: TestDays | None
    reason: TestReason | None


def parse_last_test(stored: object) -> SourceTest | None:
    if not isinstance(stored, dict):
        return None
    try:
        return SourceTest.model_validate(stored)
    except ValidationError:
        return None


# The contract's SourceTest as a source keeps its last saved-map test, read back from the stored JSON.
