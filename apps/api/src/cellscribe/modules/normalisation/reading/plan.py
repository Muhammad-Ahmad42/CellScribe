from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field

from cellscribe.modules.normalisation.packs import header_key
from cellscribe.modules.normalisation.reading.staged import Limits, ReadingError
from cellscribe.modules.normalisation.staging import ColumnMap

PARTS = {"kpi_value": "value", "kpi_numerator": "numerator", "kpi_denominator": "denominator"}


@dataclass(frozen=True)
class Part:
    index: int
    slot: int
    part: str


@dataclass(frozen=True)
class Plan:
    header_row: int
    cell: int
    date: int
    cell_header: str
    date_header: str
    parts: tuple[Part, ...]
    unmapped: int


@dataclass
class _Wanted:
    cell: str | None = None
    date: str | None = None
    kpis: dict[str, tuple[int, str]] = field(default_factory=dict)
    ignored: set[str] = field(default_factory=set)


def _wanted(column_map: ColumnMap) -> _Wanted:
    wanted = _Wanted()
    for each in column_map.columns:
        key = header_key(each.header)
        if each.kind == "cell":
            wanted.cell = wanted.cell or key
        elif each.kind == "date":
            wanted.date = wanted.date or key
        elif each.kind in PARTS and each.slot is not None:
            wanted.kpis.setdefault(key, (each.slot, PARTS[each.kind]))
        elif each.kind == "ignored":
            wanted.ignored.add(key)
    return wanted


def require_targets(column_map: ColumnMap) -> _Wanted:
    wanted = _wanted(column_map)
    if wanted.cell is None:
        raise ReadingError("no_cell_column")
    if wanted.date is None:
        raise ReadingError("no_date_column")
    if not wanted.kpis:
        raise ReadingError("no_kpi_column")
    return wanted


def _plan(row_number: int, record: Sequence[str], wanted: _Wanted, limits: Limits) -> Plan | None:
    keys = [header_key(cell) for cell in record]
    if wanted.cell not in keys or wanted.date not in keys:
        return None
    if len(record) > limits.max_columns:
        raise ReadingError("file_unreadable", "columns")
    taken: set[str] = set()
    parts, unmapped = [], 0
    for index, key in enumerate(keys):
        if not key or key in taken:
            continue
        taken.add(key)
        if key in wanted.kpis:
            slot, part = wanted.kpis[key]
            parts.append(Part(index, slot, part))
        elif key not in (wanted.cell, wanted.date) and key not in wanted.ignored:
            unmapped += 1
    if not parts:
        raise ReadingError("no_kpi_column")
    return Plan(
        row_number,
        keys.index(wanted.cell),
        keys.index(wanted.date),
        record[keys.index(wanted.cell)].strip(),
        record[keys.index(wanted.date)].strip(),
        tuple(parts),
        unmapped,
    )


def find_plan(rows: Iterable[list[str]], wanted: _Wanted, limits: Limits) -> Plan:
    for number, record in enumerate(rows, start=1):
        found = _plan(number, record, wanted, limits)
        if found is not None:
            return found
        if number >= limits.header_rows:
            break
    raise ReadingError("file_unreadable", "no_header")


# Finds the header row that fits a column map within the first rows and turns it into column positions.
