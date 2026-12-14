from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date

from cellscribe.modules.normalisation.reading.plan import Plan
from cellscribe.modules.normalisation.reading.staged import (
    BLANK,
    MISSING,
    NIL,
    PRESENT,
    SLASH_ZERO,
    Limits,
    ReadingError,
    SlotColumn,
    StagedFile,
)
from cellscribe.modules.normalisation.reading.values import parse_day, parse_number
from cellscribe.modules.normalisation.staging import STORED_REJECTS, Reject, RejectCode

DETAIL_CHARS = 200


@dataclass(frozen=True)
class Row:
    number: int
    record: list[str]
    name: str
    cell: int
    day: date


KEY_SPAN = 4_000_000


def _field(record: list[str], index: int) -> str:
    return record[index] if index < len(record) else ""


def _reject(
    staged: StagedFile, number: int, column: str | None, code: RejectCode, detail: str | None
) -> None:
    staged.rows_rejected += 1
    if len(staged.rejects) < STORED_REJECTS:
        staged.rejects.append(Reject(number, column, code, detail[:DETAIL_CHARS] if detail else None))


def _slots(plan: Plan) -> dict[int, SlotColumn]:
    slots: dict[int, SlotColumn] = {}
    for part in plan.parts:
        column = slots.setdefault(part.slot, SlotColumn(part.slot))
        setattr(column, f"has_{part.part}", True)
    return slots


def _why(found: dict[str, tuple[float, int]]) -> int:
    for part in ("value", "numerator", "denominator"):
        if part in found and found[part][1] != PRESENT:
            return found[part][1]
    return PRESENT


def _stage_values(staged: StagedFile, plan: Plan, record: list[str], decimal_comma: bool) -> None:
    seen: dict[int, dict[str, tuple[float, int]]] = {}
    for part in plan.parts:
        number, why = parse_number(_field(record, part.index), decimal_comma)
        if why == SLASH_ZERO:
            staged.slash_zero += 1
        elif why == NIL:
            staged.nil += 1
        seen.setdefault(part.slot, {})[part.part] = (number, why)
    for slot, column in staged.slots.items():
        found = seen.get(slot, {})
        column.value.append(found.get("value", (MISSING, BLANK))[0])
        column.numerator.append(found.get("numerator", (MISSING, BLANK))[0])
        column.denominator.append(found.get("denominator", (MISSING, BLANK))[0])
        column.why.append(_why(found))


def _check_limits(staged: StagedFile, plan: Plan, record: list[str], limits: Limits) -> None:
    if staged.rows_read > limits.max_rows:
        raise ReadingError("file_unreadable", "rows")
    if staged.rows_read * len(plan.parts) > limits.max_values:
        raise ReadingError("file_unreadable", "values")
    if record and max(map(len, record)) > limits.max_cell_chars:
        raise ReadingError("file_unreadable", "cell_chars")


def stage_rows(
    rows: Iterable[list[str]], plan: Plan, limits: Limits, formats: tuple[str, ...], decimal_comma: bool
) -> StagedFile:
    staged = StagedFile(slots=_slots(plan), columns_unmapped=plan.unmapped)
    names: dict[str, int] = {}
    firsts: dict[int, int] = {}
    for number, record in enumerate(rows, start=plan.header_row + 1):
        if not any(cell.strip() for cell in record):
            continue
        staged.rows_read += 1
        _check_limits(staged, plan, record, limits)
        name = _field(record, plan.cell).strip()
        if not name:
            _reject(staged, number, plan.cell_header, "unknown_cell", None)
            continue
        raw = _field(record, plan.date)
        day = parse_day(raw, formats)
        if day is None:
            _reject(staged, number, plan.date_header, "bad_date", raw)
            continue
        cell = names.setdefault(name, len(names))
        key = cell * KEY_SPAN + day.toordinal()
        if key in firsts:
            _reject(staged, number, None, "repeated_row", f"first on row {firsts[key]}")
            continue
        firsts[key] = number
        _add(staged, plan, Row(number, record, name, cell, day), decimal_comma)
    return staged


def _add(staged: StagedFile, plan: Plan, row: Row, decimal_comma: bool) -> None:
    if row.cell == len(staged.cells):
        staged.cells.append(row.name)
    staged.cell_index.append(row.cell)
    staged.days.append(row.day.toordinal())
    staged.file_rows.append(row.number)
    first, last = staged.first_day, staged.last_day
    staged.first_day = row.day if first is None else min(first, row.day)
    staged.last_day = row.day if last is None else max(last, row.day)
    _stage_values(staged, plan, row.record, decimal_comma)


# Stages the rows under a header row: rejects bad rows, counts missing values and keeps real figures.
