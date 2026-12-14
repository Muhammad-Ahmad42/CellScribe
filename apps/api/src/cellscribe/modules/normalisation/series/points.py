from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation.analysis_types import SeriesPoint
from cellscribe.modules.normalisation.baseline.window import stamps_between
from cellscribe.modules.normalisation.series import repository
from cellscribe.modules.normalisation.series.repository import Band, DayRow
from cellscribe.modules.normalisation.series.texts import WHY_CODES


def missing_code(row: DayRow | None) -> str | None:
    if row is None or row.value is not None:
        return None
    if row.outage:
        return "outage"
    return None if row.why is None else WHY_CODES.get(row.why)


def point_of(day: date, row: DayRow | None, band: Band | None) -> SeriesPoint:
    low, high = (None, None) if band is None else (band.low, band.high)
    return SeriesPoint(day, None if row is None else row.value, missing_code(row), low, high)


async def cell_series(
    session: AsyncSession, cell_id: int, slot: int, first: date, last: date
) -> list[SeriesPoint]:
    stamps = await stamps_between(session, first, last)
    rows = await repository.day_rows(session, cell_id, slot, list(stamps.values()))
    band = await repository.stored_band(session, cell_id, slot)
    return [point_of(day, rows.get(stamp), band) for day, stamp in stamps.items()]


# A cell's KPI values for each day of a range, each with the cell's stored normal range, null where missing.
