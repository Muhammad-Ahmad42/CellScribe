from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.network import repository


@dataclass(frozen=True)
class CellPlace:
    id: int
    name: str
    site_id: UUID | None
    site_code: str | None
    lat: float | None
    lon: float | None
    azimuth_deg: int | None


async def cell_places(session: AsyncSession, cell_ids: Sequence[int]) -> list[CellPlace]:
    rows = await repository.cells(session, list(cell_ids), None)
    return [CellPlace(r.id, r.name, r.site_id, r.site_code, r.lat, r.lon, r.azimuth_deg) for r in rows]


__all__ = ["CellPlace", "cell_places"]


# Network's published surface: where cells stand, for the modules that plan visits around them.
