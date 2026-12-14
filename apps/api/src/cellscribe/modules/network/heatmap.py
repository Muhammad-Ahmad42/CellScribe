from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.network import repository
from cellscribe.modules.network.cursor import decode_row, next_cursor
from cellscribe.modules.network.days import DayState, day_states, latest_analysed_day
from cellscribe.modules.network.filters import Filters, Resolved, group_ref, resolve
from cellscribe.modules.network.schemas import (
    CellRow,
    GroupRow,
    HealthDay,
    HealthGroup,
    HeatmapPage,
    NetworkHealth,
    Square,
)
from cellscribe.modules.network.squares import cell_square, group_square


@dataclass(frozen=True)
class HeatmapQuery:
    to: date | None
    days: int
    filters: Filters
    limit: int
    cursor: str | None


def _span(to: date, days: int) -> list[date]:
    return [to - timedelta(days=back) for back in range(days - 1, -1, -1)]


def _weight(squares: list[Square]) -> tuple[int, int]:
    return -sum(s.level or 0 for s in squares), -sum(1 for s in squares if s.critical)


def group_rows(found: Resolved, states: dict[date, DayState]) -> list[GroupRow]:
    return [
        GroupRow(
            id=g.id,
            name=g.name,
            cell_count=len(inside),
            squares=[group_square(states[day], inside, found.pick) for day in states],
        )
        for g, inside in _groups_in(found)
    ]


def _groups_in(found: Resolved) -> list[tuple[repository.GroupRow, frozenset[int]]]:
    allowed = frozenset(cell.id for cell in found.cells)
    return [(g, frozenset(g.cells) & allowed) for g in found.groups]


def cell_rows(found: Resolved, states: dict[date, DayState]) -> list[CellRow]:
    return [
        CellRow(
            id=cell.id,
            name=cell.name,
            squares=[cell_square(states[day], cell.id, found.pick) for day in states],
        )
        for cell in found.cells
    ]


async def heatmap(context: WorkspaceContext, session: AsyncSession, query: HeatmapQuery) -> HeatmapPage:
    found = await resolve(session, context, query.filters)
    to = query.to or await latest_analysed_day(session, datetime.now(UTC).date())
    days = [] if to is None else _span(to, query.days)
    states = await day_states(session, days)
    rows: list[GroupRow | CellRow] = (
        [*cell_rows(found, states)] if found.group else [*group_rows(found, states)]
    )
    rows.sort(key=lambda each: (_weight(each.squares), each.name))
    offset = decode_row(query.cursor)
    shown = rows[offset : offset + query.limit + 1]
    return HeatmapPage.model_validate(
        {
            "data": shown[: query.limit],
            "next_cursor": next_cursor(offset, query.limit, len(shown)),
            "total": len(rows),
            "from": days[0] if days else None,
            "to": to,
            "days": days,
            "group": group_ref(found.group),
            "ignored_filters": found.ignored,
        }
    )


async def health(session: AsyncSession, context: WorkspaceContext, days: int) -> NetworkHealth:
    found = await resolve(session, context, Filters())
    today = datetime.now(UTC)
    to = await latest_analysed_day(session, today.date()) or today.date()
    states = await day_states(session, _span(to, days))
    groups = [
        HealthGroup(id=row.id, name=row.name, days=[_day(sq) for sq in row.squares])
        for row in group_rows(found, states)
    ]
    first = to - timedelta(days=days - 1)
    return NetworkHealth.model_validate({"checked_at": today, "from": first, "to": to, "groups": groups})


def _day(square: Square) -> HealthDay:
    return HealthDay(day=square.day, level=square.level, critical=square.critical)


# The heatmap and health reads: groups or one group's cells by day, each square from its day's issues.
