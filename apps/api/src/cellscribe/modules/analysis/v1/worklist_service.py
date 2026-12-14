from dataclasses import dataclass
from datetime import UTC, date, datetime

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.analysis.results import cursors, issue_repository
from cellscribe.modules.analysis.results.cause_names import cause_names
from cellscribe.modules.analysis.results.marks import partial_mark, stale_mark
from cellscribe.modules.analysis.results.names import lookups_for
from cellscribe.modules.analysis.v1 import triage_service, worklist_store
from cellscribe.modules.analysis.v1.worklist_filters import Plan, WorklistQuery, resolve
from cellscribe.modules.analysis.v1.worklist_rows import EpisodeContext, episode_row, issue_row
from cellscribe.modules.analysis.v1.worklist_schemas import WorklistEpisodeRow, WorklistIssueRow, WorklistPage
from cellscribe.modules.analysis.v1.worklist_units import Unit, fold, order

Row = WorklistIssueRow | WorklistEpisodeRow


@dataclass(frozen=True)
class Where:
    start: int
    more: str | None
    before: str | None


def _offsets(cursor: str | None, limit: int, total: int) -> Where:
    found = cursors.decode(cursor, {"o"})
    start = 0 if found is None else min(cursors.whole(found, "o"), total)
    after = start + limit
    more = cursors.encode({"o": after}) if after < total else None
    before = cursors.encode({"o": max(0, start - limit)}) if start > 0 else None
    return Where(start, more, before)


async def _rows(session: AsyncSession, context: WorkspaceContext, page: list[Unit], day: date) -> list[Row]:
    flat = [row for unit in page for row in unit.rows]
    look = await lookups_for(session, [each["cell_id"] for each in flat])
    names = await cause_names(session)
    triage = await triage_service.triage_map(session, context, [each["id"] for each in flat])
    can, held = triage_service.can_triage(context), Capability.ISSUES_LABEL in context.capabilities
    owners = {each["owner_id"] for each in flat if each["owner_id"] is not None}
    people = await triage_service.people_named(session, owners)
    ctx = EpisodeContext(look, names, people, day, can)
    built: list[Row] = []
    for unit in page:
        if unit.group is not None:
            built.append(await episode_row(session, unit, unit.group, ctx))
        else:
            built.append(await issue_row(session, unit, look, names, (triage[unit.key], held)))
    return built


async def _units(session: AsyncSession, day: date, plan: Plan, sort: str) -> list[Unit]:
    rows = await worklist_store.picked(session, day, plan)
    ids = sorted({each["group_id"] for each in rows if each["group_id"] is not None})
    groups = await worklist_store.groups_by_id(session, ids) if ids else {}
    look = await lookups_for(session, [each["cell_id"] for each in rows])
    return order(fold(rows, groups, look, await cause_names(session)), sort)


@dataclass(frozen=True)
class Found:
    days: list[date]
    shown: date
    lead: RowMapping | None
    units: list[Unit]
    data: list[Row]
    where: Where


async def _find(session: AsyncSession, context: WorkspaceContext, query: WorklistQuery, plan: Plan) -> Found:
    days = await worklist_store.analysed_days(session)
    chosen = query.day or (days[0] if days else None)
    lead = None if chosen is None else await issue_repository.lead_run(session, chosen)
    shown = chosen or datetime.now(UTC).date()
    units = [] if lead is None else await _units(session, shown, plan, query.sort)
    where = _offsets(query.cursor, query.limit, len(units))
    page = units[where.start : where.start + query.limit]
    return Found(days, shown, lead, units, await _rows(session, context, page, shown) if page else [], where)


async def list_worklist(context: WorkspaceContext, query: WorklistQuery) -> WorklistPage:
    async with context.transaction() as session:
        plan = await resolve(session, query)
        found = await _find(session, context, query, plan)
        marks = (await partial_mark(session, found.shown), await stale_mark(session))
    lead = found.lead
    return WorklistPage(
        data=found.data,
        next_cursor=found.where.more,
        prev_cursor=found.where.before,
        total=len(found.units),
        day=found.shown,
        analysed_days=found.days,
        run_id=None if lead is None else lead["id"],
        cells_checked=None if lead is None else lead["cell_count"],
        report_id=None,
        group=plan.group,
        signature=plan.signature_ref,
        ignored_filters=plan.ignored,
        partial=marks[0],
        stale=marks[1],
        checked_at=datetime.now(UTC),
    )


# The listWorklist read: the day's issues folded into episode rows, filtered, sorted and cut into a page.
