from collections.abc import Mapping, Sequence
from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis import catalogue
from cellscribe.modules.analysis.engine.causes import SignatureView
from cellscribe.modules.analysis.engine.constants import MAD_SCALE
from cellscribe.modules.analysis.engine.levels import levels_of
from cellscribe.modules.analysis.engine.rules import Reading
from cellscribe.modules.normalisation import service as norm


def readings_by_cell(
    values: Sequence[norm.CellValues],
    baselines: Mapping[tuple[int, int], norm.Baseline],
    codes: Mapping[int, str],
) -> dict[int, dict[str, Reading]]:
    found: dict[int, dict[str, Reading]] = {}
    for cell in values:
        found[cell.cell_id] = {
            code: _reading(cell, baselines.get((cell.cell_id, slot)), slot) for slot, code in codes.items()
        }
    return found


def _reading(cell: norm.CellValues, base: norm.Baseline | None, slot: int) -> Reading:
    value = cell.slots[slot].val if slot in cell.slots else None
    if base is None:
        return Reading(value, None)
    spread = None if base.mad is None else MAD_SCALE * base.mad
    return Reading(value, base.median, spread)


def wanted_codes(signatures: Sequence[SignatureView]) -> set[str]:
    return {each.kpi for sig in signatures for each in sig.rule.conditions}


async def feature_slots(session: AsyncSession, signatures: Sequence[SignatureView]) -> dict[int, str]:
    wanted = wanted_codes(signatures)
    return {each.slot: each.code for each in await norm.kpi_catalogue(session) if each.code in wanted}


async def levels_on(
    session: AsyncSession, day: date, cells: Sequence[int], codes: Mapping[int, str]
) -> dict[int, dict[str, str]]:
    slots = list(codes)
    values = await norm.day_values(session, day, slots, list(cells))
    baselines = await norm.baselines_for_day(session, day, slots, list(cells))
    return {cell: levels_of(each) for cell, each in readings_by_cell(values, baselines, codes).items()}


async def active_signatures(session: AsyncSession) -> list[SignatureView]:
    return list(await catalogue.signatures(session))


# What the cause model reads: a KPI's reading against its normal for a cell and day, as a level.
