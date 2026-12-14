import asyncio
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.intake.service import LoadStart
from cellscribe.modules.normalisation import repository, write_repository
from cellscribe.modules.normalisation.facts import Layout, build_chunk
from cellscribe.modules.normalisation.health import Tally
from cellscribe.modules.normalisation.packs import pack_by_code
from cellscribe.modules.normalisation.reading import StagedFile
from cellscribe.modules.normalisation.staging import ColumnMap

FALLBACK_RAT = "NR"


@dataclass(frozen=True)
class Plan:
    start: LoadStart
    staged: StagedFile
    column_map: ColumnMap
    layout: Layout


async def stamp_days(session: AsyncSession, days: Iterable[int]) -> dict[int, datetime]:
    stamps: dict[int, datetime] = {}
    for ordinal in sorted(set(days)):
        day = date.fromordinal(ordinal)
        stamps[ordinal] = day_start(day, await zone_on(session, day))
    return stamps


def seen_by_cell(staged: StagedFile, ids: list[int]) -> dict[int, tuple[date, date]]:
    low: dict[int, int] = {}
    high: dict[int, int] = {}
    for row in range(len(staged)):
        cell, day = ids[staged.cell_index[row]], staged.days[row]
        low[cell] = min(low.get(cell, day), day)
        high[cell] = max(high.get(cell, day), day)
    return {cell: (date.fromordinal(low[cell]), date.fromordinal(high[cell])) for cell in low}


async def prepare_cells(session: AsyncSession, plan: Plan) -> list[int]:
    staged = plan.staged
    known = await repository.known_cells(session, staged.cells)
    new = [name for name in staged.cells if name not in known]
    if new:
        pack = pack_by_code(plan.column_map.vendor_pack)
        rat = pack.rat if pack else FALLBACK_RAT
        await repository.create_cells(session, new, rat, staged.first_day or date.today())
        known = await repository.known_cells(session, staged.cells)
    ids = [known[name] for name in staged.cells]
    await repository.widen_seen(session, await asyncio.to_thread(seen_by_cell, staged, ids))
    return ids


async def write_facts(
    session: AsyncSession, plan: Plan, ids: list[int], stamps: dict[int, datetime]
) -> Tally:
    staged, tally = plan.staged, Tally()
    if plan.start.replaces_load_id is not None:
        await write_repository.clear_replaced(session, plan.start.replaces_load_id)
    for first in range(0, len(staged), write_repository.CHUNK_ROWS):
        stop = min(first + write_repository.CHUNK_ROWS, len(staged))
        chunk = build_chunk(staged, plan.layout, first, stop)
        cells = [ids[staged.cell_index[row]] for row in range(first, stop)]
        starts = [stamps[staged.days[row]] for row in range(first, stop)]
        keys = (cells, starts)
        await write_repository.merge_chunk(session, plan.start.load_id, keys, chunk, plan.layout.slots)
        await write_repository.insert_load_rows(
            session, plan.start.load_id, keys, staged.file_rows[first:stop]
        )
        for offset, row in enumerate(range(first, stop)):
            tally.add(staged.days[row], cells[offset], chunk.outage[offset], chunk.usable[offset])
        await asyncio.sleep(0)
    return tally


# Writes a checked file in one transaction: new cells, the replaced load's slots cleared, then facts by chunk.
