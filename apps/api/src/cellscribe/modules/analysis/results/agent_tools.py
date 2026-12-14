from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.results import issue_repository, texts
from cellscribe.modules.analysis.results.cause_names import cause_names
from cellscribe.modules.analysis.results.issue_repository import DAY_BASE, IssueFilter
from cellscribe.modules.analysis.results.names import lookups_for
from cellscribe.modules.normalisation import service as normalisation

MAX_DAYS = 90
MAX_CELL_ISSUES = 50


@dataclass(frozen=True)
class WorstCell:
    rank: int
    cell_id: int
    cell_name: str
    kpi_name: str
    unit: str
    severity: str
    value: float | None
    normal: float | None
    impact_count: int | None
    impact_unit: str | None


@dataclass(frozen=True)
class CauseFact:
    name: str
    family: str
    confidence_pct: int


@dataclass(frozen=True)
class CellIssueFact:
    issue_id: str
    kpi_name: str
    unit: str
    severity: str
    value: float | None
    normal: float | None
    top_cause: CauseFact | None


@dataclass(frozen=True)
class CellExplained:
    cell_id: int
    cell_name: str
    day: date
    issues: list[CellIssueFact]


@dataclass(frozen=True)
class TrendPoint:
    day: date
    value: float | None
    low: float | None
    high: float | None


async def _day_rows(
    session: AsyncSession, day: date, cells: list[int] | None, limit: int
) -> list[dict[str, Any]]:
    pick = IssueFilter(None, cells, False, 0, limit)
    rows = await issue_repository.issue_rows(session, DAY_BASE, {"day": day}, pick)
    return [dict(each) for each in rows]


async def rank_worst_cells(session: AsyncSession, day: date, limit: int) -> list[WorstCell]:
    rows = await _day_rows(session, day, None, max(1, limit))
    look = await lookups_for(session, [each["cell_id"] for each in rows])
    found: list[WorstCell] = []
    for each in rows:
        kpi, impact = look.kpis[each["slot"]], look.impacts.get(each["slot"])
        unit = None if impact is None else impact.impact_unit
        count = each["users"] if unit == "users" else each["failed"] if unit else None
        found.append(
            WorstCell(
                each["pos"],
                each["cell_id"],
                look.cells[each["cell_id"]].name,
                kpi.name,
                kpi.unit,
                each["severity"],
                each["value"],
                each["baseline"],
                count,
                unit,
            )
        )
    return found


async def explain_cell(session: AsyncSession, day: date, cell_id: int) -> CellExplained | None:
    rows = await _day_rows(session, day, [cell_id], MAX_CELL_ISSUES)
    look = await lookups_for(session, [cell_id])
    if cell_id not in look.cells:
        return None
    names = await cause_names(session)
    issues = [
        CellIssueFact(
            str(each["id"]),
            look.kpis[each["slot"]].name,
            look.kpis[each["slot"]].unit,
            each["severity"],
            each["value"],
            each["baseline"],
            _top(each, names),
        )
        for each in rows
    ]
    return CellExplained(cell_id, look.cells[cell_id].name, day, issues)


def _top(row: dict[str, Any], names: dict[str, str]) -> CauseFact | None:
    if row["cause_code"] is None:
        return None
    return CauseFact(
        names.get(row["cause_code"]) or texts.humanise(row["cause_code"]),
        texts.family_name(row["cause_family"]),
        texts.confidence_pct(float(row["cause_probability"])),
    )


async def kpi_trend(session: AsyncSession, cell_id: int, slot: int, days: int) -> list[TrendPoint]:
    last = await issue_repository.latest_day(session) or date.today()
    first = last - timedelta(days=min(max(days, 1), MAX_DAYS) - 1)
    points = await normalisation.cell_series(session, cell_id, slot, first, last)
    return [TrendPoint(each.day, each.value, each.low, each.high) for each in points]


# The agent's read tools over analysis: the worst cells of a day, one cell explained, and a KPI's trend.
