from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import DateTime

DAYS = text(
    "SELECT period_start, CAST(CAST(val[:slot] AS text) AS double precision) AS value, flags, "
    "why[:slot] AS why "
    "FROM kpi.cell_day WHERE workspace_id = core.current_workspace() AND cell_id = :cell "
    "AND period_start = ANY(:starts)"
).bindparams(bindparam("starts", type_=ARRAY(DateTime(timezone=True))))
BAND = text(
    "SELECT days_used, CAST(CAST(median AS text) AS double precision) AS median, "
    "CAST(CAST(p10 AS text) AS double precision) AS p10, CAST(CAST(p90 AS text) AS double precision) AS p90 "
    "FROM kpi.baseline WHERE workspace_id = core.current_workspace() AND cell_id = :cell AND slot = :slot"
)
CELL = text("SELECT 1 FROM net.cell WHERE workspace_id = core.current_workspace() AND id = :cell")
KPI = text(
    "SELECT slot, unit FROM kpi.definition WHERE workspace_id = core.current_workspace() AND code = :code"
)


@dataclass(frozen=True)
class DayRow:
    value: float | None
    outage: bool
    why: int | None


@dataclass(frozen=True)
class Band:
    days_used: int
    median: float | None
    low: float | None
    high: float | None


@dataclass(frozen=True)
class KpiFound:
    slot: int
    unit: str


async def day_rows(
    session: AsyncSession, cell: int, slot: int, starts: Sequence[datetime]
) -> dict[datetime, DayRow]:
    rows = (await session.execute(DAYS, {"cell": cell, "slot": slot, "starts": list(starts)})).all()
    return {r.period_start: DayRow(r.value, bool(int(r.flags) & 1), r.why) for r in rows}


async def stored_band(session: AsyncSession, cell: int, slot: int) -> Band | None:
    row = (await session.execute(BAND, {"cell": cell, "slot": slot})).first()
    return None if row is None else Band(int(row.days_used), row.median, row.p10, row.p90)


async def cell_exists(session: AsyncSession, cell: int) -> bool:
    return await session.scalar(CELL, {"cell": cell}) is not None


async def kpi_by_code(session: AsyncSession, code: str) -> KpiFound | None:
    row = (await session.execute(KPI, {"code": code})).first()
    return None if row is None else KpiFound(int(row.slot), row.unit)


# The series queries: a cell's daily values for one slot, its stored band, the cell and the KPI by code.
