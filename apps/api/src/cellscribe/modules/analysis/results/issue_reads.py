from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.analysis.results import cursors, issue_repository, notes, texts
from cellscribe.modules.analysis.results.cause_names import cause_names
from cellscribe.modules.analysis.results.issue_repository import DAY_BASE, RUN_BASE, IssueFilter
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.results.schemas import (
    Band,
    GroupRef,
    HealthPartMeta,
    IssuePage,
    IssueQuery,
    IssueRow,
    LikelyCause,
    SeverityCounts,
    Spark,
)
from cellscribe.modules.normalisation import service as normalisation

TREND_DAYS = 14


def _trend(values: list[float | None], row: RowMapping) -> Spark:
    low, high = row["band_low"], row["band_high"]
    band = None if low is None or high is None else Band(low=low, high=high)
    return Spark(
        values=values or [row["value"]],
        band=band,
        episode_from=row["ep_start"] if row["ep_long"] else None,
    )


def _cause(row: RowMapping, names: dict[str, str], held: bool) -> LikelyCause | None:
    if row["cause_code"] is None:
        return None
    probability = float(row["cause_probability"])
    current = row["run_state"] == "done" and row["run_superseded"] is None
    allowed, withheld = texts.withheld(held, current)
    return LikelyCause(
        code=row["cause_code"],
        family=texts.family_name(row["cause_family"]),
        name=names.get(row["cause_code"]) or texts.humanise(row["cause_code"]),
        confidence_pct=texts.confidence_pct(probability),
        confidence_word=texts.confidence_word(probability),
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


def _episode_name(row: RowMapping, kpi_name: str) -> str | None:
    if row["group_id"] is not None:
        return texts.group_name(row["group_family"], row["group_sites"], row["group_name"])
    return texts.episode_name(kpi_name, row["ep_start"]) if row["ep_long"] else None


async def _row(
    session: AsyncSession, row: RowMapping, look: Lookups, names: dict[str, str], held: bool
) -> IssueRow:
    kpi, cell = look.kpis[row["slot"]], look.cells[row["cell_id"]]
    first = row["day"] - timedelta(days=TREND_DAYS - 1)
    points = await normalisation.cell_series(session, row["cell_id"], row["slot"], first, row["day"])
    impact = look.impacts.get(row["slot"])
    unit = None if impact is None else impact.impact_unit
    count = row["users"] if unit == "users" else row["failed"] if unit else None
    return IssueRow(
        id=row["id"],
        rank=row["pos"],
        cell_name=cell.name,
        episode_name=_episode_name(row, kpi.name),
        kpi_name=kpi.name,
        unit=kpi.unit,
        value=row["value"],
        normal=row["baseline"],
        missing_reason=texts.NO_VALUE if row["value"] is None else None,
        impact_count=count,
        impact_unit=unit,
        likely_cause=_cause(row, names, held),
        severity=row["severity"],
        trend=_trend([each.value for each in points], row),
        note=None,
    )


async def _focus(
    session: AsyncSession, day: date | None, run_id: UUID | None
) -> tuple[date | None, str, dict[str, object], RowMapping | None]:
    if run_id is not None:
        found = await issue_repository.run_row(session, run_id)
        if found is None:
            raise ProblemError(NOT_FOUND)
        if day is not None and day != found["day"]:
            raise ProblemError(VALIDATION, errors=[FieldError(pointer="/day", detail="is not the run's day")])
        return found["day"], RUN_BASE, {"run": run_id}, found
    chosen = day or await issue_repository.latest_day(session)
    if chosen is None:
        return None, DAY_BASE, {}, None
    return chosen, DAY_BASE, {"day": chosen}, await issue_repository.lead_run(session, chosen)


async def _group(session: AsyncSession, group: UUID | None) -> tuple[GroupRef | None, tuple[int, ...] | None]:
    if group is None:
        return None, None
    found = await normalisation.group_cells(session, group)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return GroupRef(id=group, name=found.name), found.cells


async def list_issues(context: WorkspaceContext, trace_id: str, query: IssueQuery) -> IssuePage:
    found = cursors.decode(query.cursor, {"pos"})
    after = 0 if found is None else cursors.whole(found, "pos")
    limit = query.limit
    async with context.transaction() as session:
        chosen, base, scope, lead = await _focus(session, query.day, query.run_id)
        ref, cells = await _group(session, query.group)
        if chosen is None:
            return await _page(PageParts([], None, None, None, EMPTY, ref), trace_id, context)
        pick = IssueFilter(query.severity, cells, query.one_per_episode, after, limit + 1)
        rows = list(await issue_repository.issue_rows(session, base, scope, pick))
        counts = await issue_repository.severity_counts(session, base, scope, cells)
        look = await lookups_for(session, [each["cell_id"] for each in rows])
        names, held = await cause_names(session), Capability.ISSUES_LABEL in context.capabilities
        data = [await _row(session, each, look, names, held) for each in rows[:limit]]
    more = cursors.encode({"pos": rows[limit - 1]["pos"]}) if len(rows) > limit else None
    stored = SeverityCounts(
        all=counts["total"], critical=counts["critical"], major=counts["major"], minor=counts["minor"]
    )
    return await _page(PageParts(data, more, chosen, lead, stored, ref), trace_id, context)


EMPTY = SeverityCounts(all=0, critical=0, major=0, minor=0)


@dataclass
class PageParts:
    data: list[IssueRow]
    more: str | None
    day: date | None
    lead: RowMapping | None
    counts: SeverityCounts
    group: GroupRef | None


async def _page(parts: PageParts, trace_id: str, context: WorkspaceContext) -> IssuePage:
    now = datetime.now(UTC)
    if not parts.data:
        meta = HealthPartMeta(status="ok", checked_at=now, trace_id=None)
    else:
        part = await notes.note_part(context, [each.id for each in parts.data], trace_id)
        meta = HealthPartMeta(status=part.status, checked_at=part.checked_at, trace_id=part.trace_id)
        if part.value is not None:
            parts.data = [each.model_copy(update={"note": part.value.get(each.id)}) for each in parts.data]
    lead = parts.lead
    return IssuePage(
        data=parts.data,
        next_cursor=parts.more,
        day=parts.day,
        run_id=None if lead is None else lead["id"],
        cell_count=0 if lead is None else lead["cell_count"],
        counts=parts.counts,
        group=parts.group,
        checked_at=now,
        note_part=meta,
    )


# The listIssues read: the day view or one run's issues, filtered, ranked, with trends and likely causes.
