from collections import defaultdict
from collections.abc import Sequence
from math import cos, radians, sin
from uuid import NAMESPACE_URL, UUID, uuid5

from pydantic import Field

from cellscribe.modules.changes.common import CellRef, Strict
from cellscribe.modules.network.service import CellPlace

METRES_PER_DEGREE = 111_320.0
SECTOR_OFFSET_M = 200.0
MOST_POINTS = 12


class PlannedPoint(Strict):
    id: UUID
    name: str = Field(min_length=1)
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    near_cell: CellRef


class NotEnough(Strict):
    cells_without_place: int = Field(ge=1)


class PointList(Strict):
    change_id: UUID
    data: list[PlannedPoint] = Field(max_length=MOST_POINTS)
    not_enough: NotEnough | None


def _moved(lat: float, lon: float, azimuth: int) -> tuple[float, float]:
    north = SECTOR_OFFSET_M * cos(radians(azimuth)) / METRES_PER_DEGREE
    east = SECTOR_OFFSET_M * sin(radians(azimuth)) / (METRES_PER_DEGREE * max(cos(radians(lat)), 0.01))
    return round(lat + north, 6), round(lon + east, 6)


def _id(change_id: UUID, key: str) -> UUID:
    return uuid5(NAMESPACE_URL, f"cellscribe:test-point:{change_id}:{key}")


def propose(change_id: UUID, places: Sequence[CellPlace]) -> PointList:
    by_site: dict[UUID, list[CellPlace]] = defaultdict(list)
    lost = 0
    for each in places:
        if each.site_id is None or each.lat is None or each.lon is None:
            lost += 1
        else:
            by_site[each.site_id].append(each)
    found: list[tuple[UUID, float, float, CellPlace]] = []
    for site in sorted(by_site, key=lambda key: by_site[key][0].site_code or ""):
        cells = sorted(by_site[site], key=lambda each: each.id)
        first = cells[0]
        if first.lat is not None and first.lon is not None:
            found.append((_id(change_id, f"site:{site}"), first.lat, first.lon, first))
        for cell in cells:
            if cell.azimuth_deg is None or cell.lat is None or cell.lon is None:
                lost += 1
                continue
            lat, lon = _moved(cell.lat, cell.lon, cell.azimuth_deg)
            found.append((_id(change_id, f"cell:{cell.id}"), lat, lon, cell))
    points = [
        PlannedPoint(
            id=key,
            name=f"Point {number}",
            lat=lat,
            lon=lon,
            near_cell=CellRef(id=near.id, name=near.name),
        )
        for number, (key, lat, lon, near) in enumerate(found[:MOST_POINTS], start=1)
    ]
    return PointList(
        change_id=change_id, data=points, not_enough=NotEnough(cells_without_place=lost) if lost else None
    )


# Test points proposed in code: one at each site and one 200 m out along each sector, at most twelve.
