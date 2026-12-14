from collections.abc import Sequence
from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.v1 import cell_store
from cellscribe.modules.analysis.v1.cell_schemas import CellState
from cellscribe.modules.normalisation import service as normalisation

STATE_ORDER: dict[str, int] = {"critical": 0, "major": 1, "minor": 2, "no_data": 3, "normal": 4}


async def states_on(session: AsyncSession, day: date | None, cells: Sequence[int]) -> dict[int, CellState]:
    if day is None or not cells:
        return dict.fromkeys(cells, "no_data")
    worst: dict[int, CellState] = {}
    for row in await cell_store.day_issues(session, day, cells):
        held = worst.get(row["cell_id"])
        if held is None or STATE_ORDER[row["severity"]] < STATE_ORDER[held]:
            worst[row["cell_id"]] = row["severity"]
    present = {each.cell_id for each in await normalisation.day_values(session, day, [], list(cells))}
    return {cell: worst.get(cell, "normal" if cell in present else "no_data") for cell in cells}


# A cell's state on a day: the worst severity of its issues, else within normal, else no data.
