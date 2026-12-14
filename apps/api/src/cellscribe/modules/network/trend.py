from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, timedelta
from math import ceil

from cellscribe.modules.network.forecast_schemas import Point, Reason
from cellscribe.modules.normalisation.analysis_types import SeriesPoint

WEEKS = 8
RECENT_DAYS = 7
MIN_WEEKS = 3


@dataclass(frozen=True)
class Trend:
    weeks: list[Point]
    now: float | None
    last_data_on: date | None
    change_per_week: float | None


def weekly(points: Sequence[SeriesPoint], last: date) -> list[Point]:
    first = last - timedelta(days=WEEKS * 7 - 1)
    buckets: list[list[float]] = [[] for _ in range(WEEKS)]
    for each in points:
        if each.value is not None and first <= each.day <= last:
            buckets[(each.day - first).days // 7].append(each.value)
    return [
        Point(period_start=first + timedelta(days=7 * i), value=round(sum(b) / len(b), 2) if b else None)
        for i, b in enumerate(buckets)
    ]


def slope(weeks: Sequence[Point]) -> float | None:
    known = [(i, p.value) for i, p in enumerate(weeks) if p.value is not None]
    if len(known) < MIN_WEEKS:
        return None
    mean_x = sum(i for i, _ in known) / len(known)
    mean_y = sum(v for _, v in known) / len(known)
    spread = sum((i - mean_x) ** 2 for i, _ in known)
    return round(sum((i - mean_x) * (v - mean_y) for i, v in known) / spread, 2)


def read(points: Sequence[SeriesPoint], last: date) -> Trend:
    weeks = weekly(points, last)
    seen = [each for each in points if each.value is not None]
    latest = max(seen, key=lambda each: each.day) if seen else None
    return Trend(
        weeks,
        None if latest is None else latest.value,
        None if latest is None else latest.day,
        slope(weeks),
    )


def reason_for(trend: Trend, as_of: date) -> Reason:
    if trend.last_data_on is None or (as_of - trend.last_data_on).days > RECENT_DAYS:
        return "no_recent_data"
    known = sum(1 for each in trend.weeks if each.value is not None)
    return "not_enough_history" if known < MIN_WEEKS else "not_near_limit"


def project(trend: Trend, weeks_left: float, limit: float | None, reached: date) -> list[Point]:
    if trend.now is None or trend.change_per_week is None or not trend.weeks:
        return []
    steps = max(1, ceil(weeks_left))
    start = trend.weeks[-1].period_start
    path = [
        Point(
            period_start=start + timedelta(days=7 * k), value=round(trend.now + trend.change_per_week * k, 2)
        )
        for k in range(1, steps)
    ]
    return [*path, Point(period_start=reached, value=limit)]


# Trend arithmetic in code: weekly means, the slope, the missing-projection reason and the path to the limit.
