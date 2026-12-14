from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import DateTime, Integer

from cellscribe.modules.normalisation.baseline.window import stamps_between

ACROSS = text(
    "SELECT period_start, val, num, den FROM kpi.cell_day WHERE workspace_id = core.current_workspace() "
    "AND period_start = ANY(:stamps) "
    "AND (CAST(:cells AS integer[]) IS NULL OR cell_id = ANY(CAST(:cells AS integer[])))"
).bindparams(
    bindparam("stamps", type_=ARRAY(DateTime(timezone=True))), bindparam("cells", type_=ARRAY(Integer()))
)
Parts = tuple[float | None, float | None, float | None]


@dataclass(frozen=True)
class AcrossPoint:
    day: date
    value: float | None


def _at(items: Sequence[float | None] | None, slot: int) -> float | None:
    return items[slot - 1] if items is not None and slot <= len(items) else None


def combine(agg: str, rows: list[Parts]) -> float | None:
    vals = [each[0] for each in rows if each[0] is not None]
    if agg == "ratio":
        counted = [each for each in rows if each[1] is not None and each[2] is not None]
        den = sum(each[2] or 0.0 for each in counted)
        if den > 0:
            return 100 * sum(each[1] or 0.0 for each in counted) / den
    if not vals:
        return None
    if agg == "sum":
        return sum(vals)
    if agg in ("max", "min"):
        return max(vals) if agg == "max" else min(vals)
    return sum(vals) / len(vals)


async def kpi_across(
    session: AsyncSession,
    kpi: tuple[int, str],
    cells: Sequence[int] | None,
    days: tuple[date, date],
) -> list[AcrossPoint]:
    slot, agg = kpi
    stamps = await stamps_between(session, days[0], days[1])
    values = {"stamps": list(stamps.values()), "cells": None if cells is None else list(cells)}
    by_stamp: dict[datetime, list[Parts]] = {}
    for row in (await session.execute(ACROSS, values)).all():
        by_stamp.setdefault(row.period_start, []).append(
            (_at(row.val, slot), _at(row.num, slot), _at(row.den, slot))
        )
    return [AcrossPoint(day, combine(agg, by_stamp.get(stamp, []))) for day, stamp in stamps.items()]


# One KPI across a set of cells, a day at a time, by the KPI's own rule (ratio of sums for rates).
