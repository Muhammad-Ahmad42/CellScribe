from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer

PAGE = text(
    "WITH latest AS (SELECT DISTINCT ON (cell_id) cell_id, slot, for_day, risk, days_to_limit "
    "FROM analysis.forecast WHERE workspace_id = core.current_workspace() "
    "AND (CAST(:cells AS integer[]) IS NULL OR cell_id = ANY(CAST(:cells AS integer[]))) "
    "ORDER BY cell_id, for_day DESC, days_to_limit ASC NULLS LAST, risk DESC) "
    "SELECT * FROM latest ORDER BY days_to_limit ASC NULLS LAST, cell_id LIMIT :limit OFFSET :offset"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))
COUNT = text(
    "WITH latest AS (SELECT DISTINCT ON (cell_id) cell_id, for_day "
    "FROM analysis.forecast WHERE workspace_id = core.current_workspace() "
    "AND (CAST(:cells AS integer[]) IS NULL OR cell_id = ANY(CAST(:cells AS integer[]))) "
    "ORDER BY cell_id, for_day DESC) SELECT count(*), max(for_day) FROM latest"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))


@dataclass(frozen=True)
class ForecastRow:
    cell_id: int
    slot: int
    for_day: date
    risk: float
    days_to_limit: int | None


@dataclass(frozen=True)
class ForecastCount:
    total: int
    as_of: date | None


async def latest_forecasts(
    session: AsyncSession, cells: Sequence[int] | None, offset: int, limit: int
) -> list[ForecastRow]:
    given = {"cells": None if cells is None else list(cells), "offset": offset, "limit": limit}
    rows = (await session.execute(PAGE, given)).all()
    return [ForecastRow(int(r.cell_id), int(r.slot), r.for_day, float(r.risk), r.days_to_limit) for r in rows]


async def count_forecasts(session: AsyncSession, cells: Sequence[int] | None) -> ForecastCount:
    row = (await session.execute(COUNT, {"cells": None if cells is None else list(cells)})).one()
    return ForecastCount(int(row[0]), row[1])


# Published read of analysis.forecast: each cell's latest row, soonest to its limit first, and their count.
