from dataclasses import dataclass
from datetime import date
from typing import Literal

TargetKind = Literal["cell", "date", "kpi_value", "kpi_numerator", "kpi_denominator", "ignored"]
RejectCode = Literal["unknown_cell", "bad_date", "outside_period", "repeated_row"]
TestReason = Literal["no_cell_column", "no_date_column", "no_kpi_column", "file_unreadable"]
STORED_REJECTS = 10_000


@dataclass(frozen=True)
class ColumnAssignment:
    header: str
    kind: TargetKind | None
    slot: int | None


@dataclass(frozen=True)
class ColumnMap:
    version: int
    vendor_pack: str | None
    columns: tuple[ColumnAssignment, ...]


@dataclass(frozen=True)
class Reject:
    row_number: int
    column_name: str | None
    code: RejectCode
    detail: str | None


@dataclass(frozen=True)
class CheckOutcome:
    reason: TestReason | None
    rows_read: int
    rows_rejected: int
    cells: int
    columns_unmapped: int
    first_day: date | None
    last_day: date | None
    rejects: tuple[Reject, ...]


# Types shared by normalisation's parts: a column map, a rejected row and the outcome of checking a file.
