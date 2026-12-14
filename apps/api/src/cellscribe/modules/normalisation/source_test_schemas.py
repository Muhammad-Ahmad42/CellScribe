from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.normalisation.maps_schemas import AssignmentIn
from cellscribe.modules.normalisation.settings_schemas import JobRef, Strict

TestState = Literal["running", "passed", "problems", "failed"]
TestStep = Literal["checking_file", "checking_columns", "reading_rows"]
ReasonCode = Literal["no_cell_column", "no_date_column", "no_kpi_column", "file_unreadable"]
RejectName = Literal["unknown_cell", "bad_date", "outside_period", "repeated_row"]


class TestDays(Strict):
    first: date
    last: date


class TestReasonOut(Strict):
    code: ReasonCode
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
    reason: TestReasonOut | None


class SourceTestRequest(Strict):
    columns: list[AssignmentIn] | None = Field(default=None, max_length=500)


class SourceTestAccepted(Strict):
    test: SourceTest
    job: JobRef


class RejectReason(Strict):
    code: RejectName
    text: str = Field(min_length=1)


class RejectedRow(Strict):
    row: int = Field(ge=1)
    column: str = Field(min_length=1)
    reason: RejectReason


class TestRejectPage(Strict):
    test_id: UUID
    file_name: str = Field(min_length=1)
    total: int = Field(ge=0)
    data: list[RejectedRow]
    next_cursor: str | None = Field(min_length=1)


# The contract's source test models: the request, the test as read, the 202 and a page of rejected rows.
