from datetime import UTC, date, datetime, timedelta
from statistics import median

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.analysis.results import issue_repository
from cellscribe.modules.analysis.v1.cell_schemas import Comparison, KpiSummary, KpiSummaryItem
from cellscribe.modules.analysis.v1.shared import Severity, Spark
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import KpiSetting

KEY_KPIS = 6
TREND_DAYS = 14


def _severity(kpi: KpiSetting, value: float | None) -> Severity | None:
    if value is None or kpi.target is None:
        return None
    gap = kpi.target - value if kpi.better == "higher" else value - kpi.target
    if gap <= 0:
        return None
    alarm = kpi.alarm_at
    breached = alarm is not None and (value <= alarm if kpi.better == "higher" else value >= alarm)
    return "critical" if breached else "minor"


def _comparison(kpi: KpiSetting, values: list[float | None]) -> Comparison | None:
    if kpi.target is not None:
        return Comparison(kind="target", value=kpi.target)
    earlier = [each for each in values[:-1] if each is not None]
    return Comparison(kind="normal", value=round(float(median(earlier)), 1)) if earlier else None


async def _item(session: AsyncSession, kpi: KpiSetting, day: date) -> KpiSummaryItem | None:
    series = await normalisation.kpi_across(
        session, (kpi.slot, kpi.agg), None, (day - timedelta(days=TREND_DAYS - 1), day)
    )
    values = [each.value for each in series] or [None]
    comparison = _comparison(kpi, values)
    if comparison is None:
        return None
    return KpiSummaryItem(
        kpi_code=kpi.code,
        kpi_name=kpi.name,
        value=values[-1],
        unit=kpi.unit,
        comparison=comparison,
        severity=_severity(kpi, values[-1]),
        trend=Spark(values=values, band=None, episode_from=None),
    )


async def get_kpi_summary(context: WorkspaceContext) -> KpiSummary:
    async with context.transaction() as session:
        latest = await issue_repository.latest_day(session)
        day = latest or datetime.now(UTC).date()
        catalogue = await normalisation.kpi_catalogue(session)
        ranked = sorted(catalogue, key=lambda each: (each.target is None, each.slot))[:KEY_KPIS]
        built = [await _item(session, each, day) for each in sorted(ranked, key=lambda each: each.slot)]
    return KpiSummary(
        checked_at=datetime.now(UTC),
        day=day,
        data=[each for each in built if each is not None] if latest else [],
    )


# The getKpiSummary read: the workspace's key KPIs on the latest analysed day against target or normal.
