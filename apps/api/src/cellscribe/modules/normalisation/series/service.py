from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.normalisation.analysis_types import SeriesPoint
from cellscribe.modules.normalisation.series import repository, rules
from cellscribe.modules.normalisation.series.points import cell_series
from cellscribe.modules.normalisation.series.repository import Band, KpiFound
from cellscribe.modules.normalisation.series.rules import SeriesQuery
from cellscribe.modules.normalisation.series.schemas import CellSeries, MissingReasonOut, PointOut
from cellscribe.modules.normalisation.series.texts import MISSING_TEXT


def _reason(code: str | None) -> MissingReasonOut | None:
    if code is None:
        return None
    return MissingReasonOut.model_validate({"code": code, "text": MISSING_TEXT[code]})


def _point(point: SeriesPoint, band: Band | None) -> PointOut:
    return PointOut(
        day=point.day,
        hour=None,
        value=point.value,
        low=point.low,
        high=point.high,
        median=None if band is None else band.median,
        missing_reason=_reason(point.missing),
    )


def _shape(query: SeriesQuery, found: KpiFound, points: list[SeriesPoint], band: Band | None) -> CellSeries:
    window = None if band is None or band.days_used < 1 else band.days_used
    return CellSeries(
        cell_id=query.cell_id,
        kpi_code=query.kpi,
        unit=found.unit,
        grain="day",
        points=[_point(point, band) for point in points],
        granularity="daily",
        baseline_window_days=window,
        days_loaded=sum(1 for point in points if point.value is not None),
    )


async def read_series(context: WorkspaceContext, query: SeriesQuery) -> CellSeries:
    rules.check_query(query)
    async with context.transaction() as session:
        if not await repository.cell_exists(session, query.cell_id):
            raise ProblemError(NOT_FOUND)
        found = await repository.kpi_by_code(session, query.kpi)
        if found is None:
            raise rules.unknown_kpi(query.kpi)
        points = await cell_series(session, query.cell_id, found.slot, query.first, query.last)
        band = await repository.stored_band(session, query.cell_id, found.slot)
    return _shape(query, found, points, band)


# getCellSeries: checks the query, reads the cell's points and band, and shapes the contract's answer.
