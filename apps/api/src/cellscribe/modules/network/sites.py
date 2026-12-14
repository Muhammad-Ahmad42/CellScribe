from collections import defaultdict
from dataclasses import dataclass
from datetime import UTC, date, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.network.cursor import decode_row, next_cursor
from cellscribe.modules.network.days import DayState, latest_analysed_day
from cellscribe.modules.network.days import day_state as read_day
from cellscribe.modules.network.filters import Filters, Resolved, group_ref, resolve
from cellscribe.modules.network.repository import CellRow
from cellscribe.modules.network.schemas import CellState, NetworkSite, SiteCell, SitePage

ORDER: tuple[CellState, ...] = ("critical", "major", "minor", "normal", "no_data")


@dataclass(frozen=True)
class SiteQuery:
    day: date | None
    filters: Filters
    limit: int
    cursor: str | None


def cell_state(state: DayState, cell: CellRow, found: Resolved) -> CellState | None:
    worst = state.worst_by_cell(found.pick.severities, found.pick.kpi_name).get(cell.id)
    narrowed = bool(found.pick.severities) or found.pick.kpi_name is not None
    if worst is not None:
        return (
            "critical" if worst.severity == "critical" else "major" if worst.severity == "major" else "minor"
        )
    if narrowed:
        return None
    return "normal" if state.analysed and cell.id in state.with_data else "no_data"


def _worst_of(states: list[CellState]) -> CellState:
    return min(states, key=ORDER.index)


def _group_sites(state: DayState, found: Resolved) -> dict[UUID, list[tuple[CellRow, CellState]]]:
    sites: dict[UUID, list[tuple[CellRow, CellState]]] = defaultdict(list)
    for cell in found.cells:
        shown = cell_state(state, cell, found)
        if cell.site_id is not None and shown is not None:
            sites[cell.site_id].append((cell, shown))
    return sites


async def _top_issue(session: AsyncSession, state: DayState, cell: CellRow) -> UUID | None:
    if state.worst_by_cell().get(cell.id) is None:
        return None
    explained = await analysis.explain_cell(session, state.day, cell.id)
    return UUID(explained.issues[0].issue_id) if explained and explained.issues else None


async def _site(
    session: AsyncSession, state: DayState, members: list[tuple[CellRow, CellState]]
) -> NetworkSite:
    members.sort(key=lambda each: (ORDER.index(each[1]), each[0].name))
    first = members[0][0]
    cells = [
        SiteCell(
            id=cell.id,
            name=cell.name,
            band=cell.band,
            azimuth_deg=cell.azimuth_deg,
            state=shown,
            top_issue_id=await _top_issue(session, state, cell),
        )
        for cell, shown in members
    ]
    return NetworkSite(
        id=first.site_id or UUID(int=0),
        code=first.site_code or "",
        lat=first.lat,
        lon=first.lon,
        state=_worst_of([each[1] for each in members]),
        cell_count=len(members),
        cells=cells,
    )


async def sites(session: AsyncSession, context: WorkspaceContext, query: SiteQuery) -> SitePage:
    found = await resolve(session, context, query.filters)
    day = query.day or await latest_analysed_day(session, datetime.now(UTC).date())
    state = await read_day(session, day) if day is not None else DayState(datetime.now(UTC).date(), False)
    grouped = _group_sites(state, found)
    ordered = sorted(
        grouped.values(),
        key=lambda mem: (ORDER.index(_worst_of([m[1] for m in mem])), mem[0][0].site_code or ""),
    )
    offset = decode_row(query.cursor)
    window = ordered[offset : offset + query.limit + 1]
    built = [await _site(session, state, list(members)) for members in window[: query.limit]]
    bare = sum(1 for members in ordered if members[0][0].lat is None or members[0][0].lon is None)
    return SitePage(
        data=built,
        next_cursor=next_cursor(offset, query.limit, len(window)),
        total=len(ordered),
        day=day,
        without_coordinates=bare,
        group=group_ref(found.group),
        ignored_filters=found.ignored,
    )


# The map's sites: cells grouped by site with their state on a day, worst first, with each worst issue.
