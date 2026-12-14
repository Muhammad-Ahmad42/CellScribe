import math
from collections.abc import Sequence
from dataclasses import dataclass
from uuid import NAMESPACE_URL, UUID, uuid5

from cellscribe.modules.field.web.net_reads import CellPlace

SECTOR_DISTANCE_M = 200
MAX_POINTS = 12
METRES_PER_DEGREE = 111_320.0


@dataclass(frozen=True)
class ProposedPoint:
    id: UUID
    name: str
    lat: float
    lon: float
    near_cell: CellPlace


def point_id(change_id: UUID, key: str) -> UUID:
    return uuid5(NAMESPACE_URL, f"cellscribe:test-point:{change_id}:{key}")


def moved(lat: float, lon: float, azimuth_deg: int) -> tuple[float, float]:
    bearing = math.radians(azimuth_deg)
    north = SECTOR_DISTANCE_M * math.cos(bearing)
    east = SECTOR_DISTANCE_M * math.sin(bearing)
    return lat + north / METRES_PER_DEGREE, lon + east / (METRES_PER_DEGREE * math.cos(math.radians(lat)))


def propose(change_id: UUID, cells: Sequence[CellPlace]) -> list[ProposedPoint]:
    placed = [cell for cell in cells if cell.lat is not None and cell.lon is not None]
    if not placed:
        return []
    first = placed[0]
    found = [
        ProposedPoint(
            point_id(change_id, "site"), "At the site", float(first.lat or 0), float(first.lon or 0), first
        )
    ]
    for cell in placed:
        if cell.azimuth_deg is None:
            continue
        lat, lon = moved(float(cell.lat or 0), float(cell.lon or 0), cell.azimuth_deg)
        found.append(
            ProposedPoint(
                point_id(change_id, f"cell:{cell.id}"), f"Sector {cell.sector or 1}", lat, lon, cell
            )
        )
    return found[:MAX_POINTS]


# The test points proposed around a change's cells: one at the site, one per sector 200 m along its azimuth.
