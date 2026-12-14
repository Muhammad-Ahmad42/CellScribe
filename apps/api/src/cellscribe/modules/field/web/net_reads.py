from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

CELLS = text(
    "SELECT c.id, c.name, c.band, c.sector, c.pci, c.azimuth_deg, c.site_id, s.code, s.lat, s.lon "
    "FROM net.cell c LEFT JOIN net.site s ON s.workspace_id = c.workspace_id AND s.id = c.site_id "
    "WHERE c.workspace_id = core.current_workspace() AND c.id = ANY(CAST(:ids AS integer[])) "
    "ORDER BY c.sector NULLS LAST, c.id"
)


@dataclass(frozen=True)
class CellPlace:
    id: int
    name: str
    band: str | None
    sector: int | None
    pci: int | None
    azimuth_deg: int | None
    site_id: UUID | None
    site_code: str | None
    lat: float | None
    lon: float | None


async def cells_by_id(session: AsyncSession, ids: Sequence[int]) -> list[CellPlace]:
    rows = await session.execute(CELLS, {"ids": list(ids)})
    return [CellPlace(*row) for row in rows]


# The one place the field module reads net.cell and net.site, read-only, for visit sites and cells.
