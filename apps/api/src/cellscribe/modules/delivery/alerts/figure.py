from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation import service as normalisation

HALF = 2


async def group_figure(
    session: AsyncSession, group_id: UUID, slot: int, aggregation: str, day: date
) -> float | None:
    group = await normalisation.group_cells(session, group_id)
    if group is None or not group.cells:
        return None
    values = await normalisation.day_values(session, day, [slot], group.cells)
    found = [figure for each in values if (figure := each.slots[slot].val) is not None]
    if len(found) * HALF < len(group.cells):
        return None
    if aggregation == "sum":
        return float(sum(found))
    if aggregation == "max":
        return float(max(found))
    if aggregation == "min":
        return float(min(found))
    return float(sum(found)) / len(found)


def crossed(operator: str, figure: float, threshold: float) -> bool:
    return figure < threshold if operator == "below" else figure > threshold


# A group's figure for a day from its cells' values (none with under half reporting), and the crossing test.
