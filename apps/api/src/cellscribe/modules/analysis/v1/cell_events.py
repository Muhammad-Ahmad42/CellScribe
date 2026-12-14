from datetime import date, datetime, timedelta

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import flag_is_on
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.analysis.results import cursors
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.v1 import cell_store
from cellscribe.modules.analysis.v1.cell_schemas import CellEvent, CellEventPage, EventRef
from cellscribe.modules.analysis.v1.cell_service import refuse_unassigned
from cellscribe.modules.normalisation import service as normalisation

MAX_DAYS = 90
SOURCE = "CellScribe analysis"


def _check(first: date, last: date) -> None:
    if last < first:
        raise ProblemError(
            VALIDATION,
            errors=[FieldError(pointer="/to", detail="Must not be before from", code="from_after_to")],
        )
    if (last - first).days > MAX_DAYS:
        raise ProblemError(
            VALIDATION,
            errors=[FieldError(pointer="/to", detail="At most 90 days after from", code="range_too_long")],
        )


def _drop(row: RowMapping, look: Lookups, at: datetime) -> CellEvent:
    kpi = look.kpis[row["slot"]]
    value, normal = row["value"], row["baseline"]
    detail = (
        None
        if value is None or normal is None
        else f"{value:g}{kpi.unit} against a normal of {normal:g}{kpi.unit}"
    )
    return CellEvent(
        id=f"drop-{row['id']}",
        at=at,
        kind="kpi_drop",
        title=f"{kpi.name} fell below normal",
        detail=detail,
        source=SOURCE,
        cleared_at=None,
        ref=EventRef(kind="issue", id=row["id"]),
    )


async def _logged(
    session: AsyncSession, context: WorkspaceContext, cell_id: int, window: tuple[datetime, datetime]
) -> list[CellEvent]:
    alarms = flag_is_on(FlagName.ALARMS, context.overrides)
    rows = await normalisation.cell_events(session, cell_id, window[0], window[1], alarms=alarms)
    return [
        CellEvent(
            id=each.id,
            at=each.at,
            kind=each.kind,
            title=each.title,
            detail=each.detail,
            source=each.source,
            cleared_at=each.cleared_at,
            ref=None,
        )
        for each in rows
    ]


async def _drops(session: AsyncSession, cell_id: int, days: tuple[date, date]) -> list[CellEvent]:
    rows = await cell_store.history(session, cell_id, days, (0, 500))
    look = await lookups_for(session, [])
    found = []
    for row in rows:
        found.append(_drop(row, look, day_start(row["day"], await zone_on(session, row["day"]))))
    return found


async def list_cell_events(
    context: WorkspaceContext, cell_id: int, days: tuple[date, date], page: tuple[str | None, int]
) -> CellEventPage:
    refuse_unassigned(context)
    _check(days[0], days[1])
    found = cursors.decode(page[0], {"o"})
    start, limit = (0 if found is None else cursors.whole(found, "o")), page[1]
    async with context.transaction() as session:
        if await normalisation.cell_full(session, cell_id) is None:
            raise ProblemError(NOT_FOUND)
        first = day_start(days[0], await zone_on(session, days[0]))
        last = day_start(days[1] + timedelta(days=1), await zone_on(session, days[1]))
        events = await _logged(session, context, cell_id, (first, last)) + await _drops(
            session, cell_id, days
        )
    events.sort(key=lambda each: (each.at, each.id), reverse=True)
    more = cursors.encode({"o": start + limit}) if len(events) > start + limit else None
    return CellEventPage(data=events[start : start + limit], next_cursor=more)


# The listCellEvents read: a cell's changes, alarms and KPI drops over a period, newest first.
