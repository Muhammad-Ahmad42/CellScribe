from collections.abc import Sequence
from datetime import date

from cellscribe.modules.analysis.engine.constants import LOWEST_MAX_DAYS, LOWEST_MIN_DAYS


def lowest_in_days(
    day: date, value: float | None, better: str, prior: Sequence[tuple[date, float | None]]
) -> int | None:
    if value is None:
        return None
    points = [
        (each, seen) for each, seen in prior if seen is not None and 0 < (day - each).days <= LOWEST_MAX_DAYS
    ]
    if len(points) < LOWEST_MIN_DAYS:
        return None
    as_bad = [each for each, seen in points if (seen <= value if better == "higher" else seen >= value)]
    reach = (day - (max(as_bad) if as_bad else min(each for each, _ in points))).days
    return reach if reach >= LOWEST_MIN_DAYS else None


# How many days back a value is the worst, up to 90, and null under 7.
