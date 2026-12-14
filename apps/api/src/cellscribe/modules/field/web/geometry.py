import math
from collections.abc import Sequence
from datetime import datetime
from itertools import pairwise

EARTH_M = 6_371_000.0
TOLERANCE_M = 10.0
MAX_POINTS = 2000
Fix = tuple[float, float, datetime]


def metres_between(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat_a, lat_b = math.radians(a[0]), math.radians(b[0])
    dlat, dlon = lat_b - lat_a, math.radians(b[1] - a[1])
    h = math.sin(dlat / 2) ** 2 + math.cos(lat_a) * math.cos(lat_b) * math.sin(dlon / 2) ** 2
    return 2 * EARTH_M * math.asin(min(1.0, math.sqrt(h)))


def length_m(fixes: Sequence[Fix]) -> int:
    return round(sum(metres_between((a[0], a[1]), (b[0], b[1])) for a, b in pairwise(fixes)))


def thinned(fixes: Sequence[Fix]) -> list[Fix]:
    if not fixes:
        return []
    kept = [fixes[0]]
    for fix in fixes[1:-1]:
        if metres_between((kept[-1][0], kept[-1][1]), (fix[0], fix[1])) >= TOLERANCE_M:
            kept.append(fix)
    if len(fixes) > 1:
        kept.append(fixes[-1])
    return kept


def simplified(fixes: Sequence[Fix]) -> list[Fix]:
    kept = thinned(fixes)
    if len(kept) <= MAX_POINTS:
        return kept
    step = (len(kept) - 1) / (MAX_POINTS - 1)
    return [kept[round(index * step)] for index in range(MAX_POINTS)]


# Route geometry for K14: the length of a recorded path and its simplification to 10 m and 2,000 points.
