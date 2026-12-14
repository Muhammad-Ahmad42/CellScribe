import math
from dataclasses import dataclass, field

from cellscribe.modules.normalisation.reading import SlotColumn, StagedFile

REAL_MAX = 3.0e38
OUTAGE_FLAG = 1


@dataclass(frozen=True)
class Layout:
    slots: tuple[int, ...]
    size: int
    columns: tuple[SlotColumn, ...]
    counters: bool
    alarm: tuple[int, float] | None


@dataclass
class Chunk:
    vals: list[str] = field(default_factory=list)
    nums: list[str | None] = field(default_factory=list)
    dens: list[str | None] = field(default_factory=list)
    whys: list[str | None] = field(default_factory=list)
    flags: list[int] = field(default_factory=list)
    outage: list[bool] = field(default_factory=list)
    usable: list[bool] = field(default_factory=list)


def layout_of(staged: StagedFile, alarms: dict[int, float]) -> Layout:
    slots = tuple(sorted(staged.slots))
    columns = tuple(staged.slots[slot] for slot in slots)
    counters = any(column.has_numerator or column.has_denominator for column in columns)
    chosen = next((slot for slot in slots if slot in alarms and staged.slots[slot].has_value), None)
    return Layout(
        slots,
        slots[-1] if slots else 0,
        columns,
        counters,
        None if chosen is None else (chosen, alarms[chosen]),
    )


def _finite(number: float) -> bool:
    return math.isfinite(number) and abs(number) <= REAL_MAX


def _text(number: float) -> str:
    return repr(number) if _finite(number) else "NULL"


def _array(items: list[str]) -> str:
    return "{" + ",".join(items) + "}"


def _present(column: SlotColumn, row: int) -> bool:
    if column.has_value:
        return _finite(column.value[row])
    return _finite(column.numerator[row]) and _finite(column.denominator[row])


def _anything(column: SlotColumn, row: int) -> bool:
    return _finite(column.value[row]) or _finite(column.numerator[row]) or _finite(column.denominator[row])


def _row_outage(layout: Layout, row: int) -> bool:
    if not any(_anything(column, row) for column in layout.columns):
        return True
    if layout.alarm is None:
        return False
    column = layout.columns[layout.slots.index(layout.alarm[0])]
    return _finite(column.value[row]) and column.value[row] < layout.alarm[1]


def _literals(layout: Layout, row: int) -> tuple[str, str | None, str | None, str | None]:
    vals = ["NULL"] * layout.size
    nums = ["NULL"] * layout.size
    dens = ["NULL"] * layout.size
    whys = ["NULL"] * layout.size
    for slot, column in zip(layout.slots, layout.columns, strict=True):
        vals[slot - 1] = _text(column.value[row])
        nums[slot - 1] = _text(column.numerator[row])
        dens[slot - 1] = _text(column.denominator[row])
        if column.why[row]:
            whys[slot - 1] = str(column.why[row])
    why = _array(whys) if any(item != "NULL" for item in whys) else None
    return (
        _array(vals),
        _array(nums) if layout.counters else None,
        _array(dens) if layout.counters else None,
        why,
    )


def build_chunk(staged: StagedFile, layout: Layout, first: int, stop: int) -> Chunk:
    chunk = Chunk()
    for row in range(first, stop):
        val, num, den, why = _literals(layout, row)
        out = _row_outage(layout, row)
        chunk.vals.append(val)
        chunk.nums.append(num)
        chunk.dens.append(den)
        chunk.whys.append(why)
        chunk.outage.append(out)
        chunk.flags.append(OUTAGE_FLAG if out else 0)
        chunk.usable.append(not out and all(_present(column, row) for column in layout.columns))
    return chunk


# Turns staged rows into the text arrays of kpi.cell_day, with each row's outage flag and usability.
