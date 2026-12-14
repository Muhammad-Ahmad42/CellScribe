import math
from array import array
from dataclasses import dataclass, field
from datetime import date

from cellscribe.modules.normalisation.staging import Reject, TestReason

PRESENT = 0
SLASH_ZERO = 1
NIL = 2
BLANK = 3
NOT_A_NUMBER = 4
MISSING = math.nan


@dataclass(frozen=True)
class Limits:
    max_rows: int = 1_048_576
    max_columns: int = 500
    max_cell_chars: int = 1_000
    header_rows: int = 20
    max_values: int = 50_000_000


class ReadingError(Exception):
    def __init__(self, reason: TestReason, detail: str | None = None) -> None:
        super().__init__(reason)
        self.reason: TestReason = reason
        self.detail = detail


@dataclass(slots=True)
class SlotColumn:
    slot: int
    has_value: bool = False
    has_numerator: bool = False
    has_denominator: bool = False
    value: array[float] = field(default_factory=lambda: array("d"))
    numerator: array[float] = field(default_factory=lambda: array("d"))
    denominator: array[float] = field(default_factory=lambda: array("d"))
    why: array[int] = field(default_factory=lambda: array("B"))


@dataclass(slots=True)
class StagedFile:
    cells: list[str] = field(default_factory=list)
    cell_index: array[int] = field(default_factory=lambda: array("I"))
    days: array[int] = field(default_factory=lambda: array("i"))
    file_rows: array[int] = field(default_factory=lambda: array("I"))
    slots: dict[int, SlotColumn] = field(default_factory=dict)
    rejects: list[Reject] = field(default_factory=list)
    rows_read: int = 0
    rows_rejected: int = 0
    slash_zero: int = 0
    nil: int = 0
    columns_unmapped: int = 0
    first_day: date | None = None
    last_day: date | None = None

    def __len__(self) -> int:
        return len(self.days)

    def cell_name(self, row: int) -> str:
        return self.cells[self.cell_index[row]]

    def day(self, row: int) -> date:
        return date.fromordinal(self.days[row])


# The staged file and its limits: columns in arrays, NaN for a missing figure, one error type.
