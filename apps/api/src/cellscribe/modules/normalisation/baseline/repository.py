from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Boolean, Date, DateTime, Integer, SmallInteger

from cellscribe.modules.normalisation.baseline.window import Window

COMPUTE = text(
    "WITH defs AS (SELECT slot, agg FROM kpi.definition "
    "WHERE workspace_id = core.current_workspace() AND slot = ANY(:slots)), "
    "w AS (SELECT cd.cell_id, d.slot, CAST(CAST(cd.val[d.slot] AS text) AS double precision) AS v "
    "FROM kpi.cell_day cd JOIN defs d ON true "
    "WHERE cd.workspace_id = core.current_workspace() AND cd.period_start = ANY(:starts) "
    "AND cd.val[d.slot] IS NOT NULL AND (d.agg = 'availability' OR cd.flags & 1 = 0) "
    "AND (CAST(:cells AS integer[]) IS NULL OR cd.cell_id = ANY(CAST(:cells AS integer[])))), "
    "m AS (SELECT cell_id, slot, count(*) AS n, percentile_cont(0.5) WITHIN GROUP (ORDER BY v) AS median, "
    "percentile_cont(0.1) WITHIN GROUP (ORDER BY v) AS p10, "
    "percentile_cont(0.9) WITHIN GROUP (ORDER BY v) AS p90 FROM w GROUP BY cell_id, slot), "
    "res AS (SELECT m.cell_id, m.slot, m.n, m.median, m.p10, m.p90, "
    "(SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY abs(w.v - m.median)) FROM w "
    "WHERE w.cell_id = m.cell_id AND w.slot = m.slot) AS mad FROM m), "
    "written AS (INSERT INTO kpi.baseline (workspace_id, cell_id, slot, window_end, days_used, median, "
    "p10, p90, mad) SELECT core.current_workspace(), cell_id, slot, :window_end, n, median, p10, p90, mad "
    "FROM res ON CONFLICT (workspace_id, cell_id, slot) DO UPDATE SET window_end = EXCLUDED.window_end, "
    "days_used = EXCLUDED.days_used, median = EXCLUDED.median, p10 = EXCLUDED.p10, p90 = EXCLUDED.p90, "
    "mad = EXCLUDED.mad WHERE kpi.baseline.window_end < EXCLUDED.window_end "
    "OR (CAST(:same AS boolean) AND kpi.baseline.window_end = EXCLUDED.window_end)) "
    "SELECT cell_id, slot, n, CAST(CAST(CAST(median AS real) AS text) AS double precision) AS median, "
    "CAST(CAST(CAST(p10 AS real) AS text) AS double precision) AS p10, "
    "CAST(CAST(CAST(p90 AS real) AS text) AS double precision) AS p90, "
    "CAST(CAST(CAST(mad AS real) AS text) AS double precision) AS mad FROM res"
).bindparams(
    bindparam("slots", type_=ARRAY(SmallInteger())),
    bindparam("starts", type_=ARRAY(DateTime(timezone=True))),
    bindparam("cells", type_=ARRAY(Integer())),
    bindparam("window_end", type_=Date()),
    bindparam("same", type_=Boolean()),
)
LATEST = text("SELECT max(period_start) FROM kpi.cell_day WHERE workspace_id = core.current_workspace()")


@dataclass(frozen=True)
class Computed:
    cell_id: int
    slot: int
    days_used: int
    median: float | None
    p10: float | None
    p90: float | None
    mad: float | None


async def compute(
    session: AsyncSession,
    window: Window,
    slots: Sequence[int],
    cells: Sequence[int] | None,
    same_day: bool,
) -> list[Computed]:
    values = {
        "slots": list(slots),
        "starts": list(window.stamps),
        "cells": None if cells is None else list(cells),
        "window_end": window.end,
        "same": same_day,
    }
    rows = (await session.execute(COMPUTE, values)).all()
    return [Computed(int(r.cell_id), int(r.slot), int(r.n), r.median, r.p10, r.p90, r.mad) for r in rows]


async def latest_period(session: AsyncSession) -> datetime | None:
    found = await session.scalar(LATEST)
    return found if isinstance(found, datetime) else None


# The baseline query: percentiles and MAD over the window's daily values, written only when newer.
