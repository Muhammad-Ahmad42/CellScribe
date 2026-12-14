from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.roles import Role
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.core.zones import day_start, local_day, zone_on
from cellscribe.modules.field.web import change_reads, net_reads, visit_repository
from cellscribe.modules.field.web.change_view import change_detail
from cellscribe.modules.field.web.schemas_visit import Visit, VisitChangeDetail, VisitCounts, VisitPage
from cellscribe.modules.field.web.visit_repository import VisitRow
from cellscribe.modules.field.web.visit_view import VisitParts, missing_plan, visit_view

NAMES = text("SELECT user_id, display_name FROM core.member_names()")
FORMER_MEMBER = "Former member"


@dataclass(frozen=True)
class DayQuery:
    day: date | None
    person: str | None
    state: str | None
    limit: int
    cursor: str | None


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return {row[0]: str(row[1]) for row in await session.execute(NAMES)}


def own_only(context: WorkspaceContext) -> UUID | None:
    return context.user_id if context.role is Role.FIELD_ENGINEER else None


async def change_cards(session: AsyncSession, ids: set[UUID]) -> dict[UUID, VisitChangeDetail]:
    now, found = datetime.now(UTC), {}
    for change_id in ids:
        row = await change_reads.change_row(session, change_id)
        if row is None:
            continue
        verdict = await change_reads.latest_verification(session, change_id)
        baseline = await change_reads.baseline_row(session, change_id)
        found[change_id] = change_detail(row, verdict, baseline, now)
    return found


async def build_parts(
    session: AsyncSession, context: WorkspaceContext, rows: Sequence[VisitRow]
) -> VisitParts:
    ids = [row.id for row in rows]
    cells = await net_reads.cells_by_id(session, sorted({c for row in rows for c in row.cell_ids}))
    return VisitParts(
        cells={cell.id: cell for cell in cells},
        sessions=await visit_repository.sessions_of(session, ids),
        points=await visit_repository.points_of(session, ids),
        names=await member_names(session),
        changes=await change_cards(session, {row.change_id for row in rows if row.change_id}),
        can_plan=Capability.VISITS_PLAN in context.capabilities,
    )


async def workspace_zone(session: AsyncSession) -> tuple[ZoneInfo, date]:
    zone = await zone_on(session, datetime.now(UTC).date())
    return zone, local_day(datetime.now(UTC), zone)


def sort_key(visit: Visit) -> tuple[bool, str, datetime, str]:
    name = "" if visit.assignee is None else visit.assignee.name.lower()
    return visit.assignee is not None, name, visit.due_at, str(visit.id)


def counts_of(visits: Sequence[Visit]) -> VisitCounts:
    tally = {
        name: sum(1 for v in visits if v.state == name)
        for name in ("not_assigned", "assigned", "in_progress", "done")
    }
    return VisitCounts(all=len(visits), **tally)


def narrow(visits: list[Visit], query: DayQuery) -> list[Visit]:
    if query.person == "unassigned":
        visits = [v for v in visits if v.assignee is None]
    elif query.person is not None:
        visits = [v for v in visits if v.assignee is not None and str(v.assignee.id) == query.person]
    return [v for v in visits if query.state is None or v.state == query.state]


def after_cursor(visits: list[Visit], cursor: str | None) -> list[Visit]:
    if cursor is None:
        return visits
    ids = [str(v.id) for v in visits]
    if cursor not in ids:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])
    return visits[ids.index(cursor) + 1 :]


def plan_actions(context: WorkspaceContext) -> tuple[list[str], list[object]]:
    if Capability.VISITS_PLAN in context.capabilities:
        return ["plan"], []
    return [], [missing_plan("plan")]


async def day_page(context: WorkspaceContext, query: DayQuery) -> VisitPage:
    async with context.transaction() as session:
        zone, today = await workspace_zone(session)
        day = query.day or today
        start = day_start(day, zone)
        rows = await visit_repository.day_visits(
            session, start, day_start(day + timedelta(days=1), zone), own_only(context)
        )
        parts = await build_parts(session, context, rows)
    visits = sorted((visit_view(row, parts, zone) for row in rows), key=sort_key)
    matching = narrow(visits, query)
    page = after_cursor(matching, query.cursor)
    shown = page[: query.limit]
    allowed, withheld = plan_actions(context)
    return VisitPage.model_validate(
        {
            "data": shown,
            "next_cursor": str(shown[-1].id) if len(page) > query.limit else None,
            "total": len(matching),
            "day": day,
            "counts": counts_of(visits),
            "removed": [],
            "sync_cursor": None,
            "allowed_actions": allowed,
            "withheld_actions": withheld,
        }
    )


async def one_visit(context: WorkspaceContext, visit_id: UUID) -> tuple[Visit, int]:
    async with context.transaction() as session:
        row = await visit_repository.one_visit(session, visit_id, own_only(context))
        if row is None:
            raise ProblemError(NOT_FOUND)
        zone, _ = await workspace_zone(session)
        parts = await build_parts(session, context, [row])
    return visit_view(row, parts, zone), row.version


# The web's visit reads: a day's page with counts, ordered by engineer, and one visit by its ID.
