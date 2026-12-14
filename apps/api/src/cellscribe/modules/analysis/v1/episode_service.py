from collections import defaultdict
from collections.abc import Sequence
from datetime import timedelta
from uuid import UUID

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.analysis.results import detail_repository, issue_repository, texts
from cellscribe.modules.analysis.results.cause_names import cause_names
from cellscribe.modules.analysis.results.marks import first_load, partial_mark, stale_mark
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.v1 import episode_store
from cellscribe.modules.analysis.v1.episode_schemas import (
    EpisodeDetail,
    EpisodeImpact,
    EpisodeKpi,
    EpisodeSeries,
    NormalRange,
    SeriesPoint,
)
from cellscribe.modules.analysis.v1.shared import GroupBrief, RunRef
from cellscribe.modules.analysis.v1.worklist_rows import (
    cause_brief,
    cause_state,
    impact_of,
    kpi_ref,
    middle,
    missing,
)
from cellscribe.modules.normalisation import service as normalisation

WINDOW_DAYS = 14


async def group_row(session: AsyncSession, episode_id: UUID) -> RowMapping:
    found = await episode_store.episode_row(session, episode_id)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return found


def _by_slot(rows: Sequence[RowMapping]) -> dict[int, list[RowMapping]]:
    found: dict[int, list[RowMapping]] = defaultdict(list)
    for each in rows:
        found[each["slot"]].append(each)
    return found


def _kpis(look: Lookups, by_slot: dict[int, list[RowMapping]]) -> list[EpisodeKpi]:
    ranked = sorted(by_slot, key=lambda slot: (-len({r["cell_id"] for r in by_slot[slot]}), slot))
    return [
        EpisodeKpi(
            code=look.kpis[slot].code,
            name=look.kpis[slot].name,
            unit=look.kpis[slot].unit,
            better=look.kpis[slot].better,
            cell_count=len({r["cell_id"] for r in by_slot[slot]}),
        )
        for slot in ranked
    ]


def _impacts(look: Lookups, by_slot: dict[int, list[RowMapping]]) -> list[EpisodeImpact]:
    found = []
    for slot, rows in by_slot.items():
        count, unit = impact_of(look, rows)
        if unit is not None:
            found.append(EpisodeImpact(kpi_code=look.kpis[slot].code, count=count, unit=unit))
    return found


async def get_episode(context: WorkspaceContext, episode_id: UUID) -> EpisodeDetail:
    async with context.transaction() as session:
        group = await group_row(session, episode_id)
        rows = await episode_store.members(session, episode_id)
        look = await lookups_for(session, [each["cell_id"] for each in rows])
        by_slot = _by_slot(rows)
        names = await cause_names(session)
        cause = cause_brief(group, names)
        groups = await normalisation.groups_of(session, sorted({each["cell_id"] for each in rows}))
        load = await detail_repository.run_load(session, group["run_id"]) or await first_load(
            session, group["run_day"]
        )
        partial, stale = await partial_mark(session, group["run_day"]), await stale_mark(session)
        return EpisodeDetail(
            id=group["id"],
            name=texts.group_name(group["family"], group["site_count"], group["name"]),
            severity=group["severity"],
            started_on=group["started_on"],
            ended_on=group["ended_on"],
            started_at=None,
            cell_count=group["cell_count"],
            site_count=group["site_count"],
            kpis=_kpis(look, by_slot),
            groups=[GroupBrief(id=each.id, name=each.name, kind=each.kind) for each in groups],
            impact=_impacts(look, by_slot),
            cause=cause,
            cause_state="named" if cause else cause_state(None, list(rows)),
            load_id=load,
            run=RunRef(
                id=group["run_id"],
                kind=group["run_kind"],
                day=group["run_day"],
                state=group["run_state"],
                superseded_by=group["superseded_by"],
            ),
            partial=partial,
            stale=stale,
        )


async def episode_series(context: WorkspaceContext, episode_id: UUID, kpi: str | None) -> EpisodeSeries:
    async with context.transaction() as session:
        group = await group_row(session, episode_id)
        rows = await episode_store.members(session, episode_id)
        look = await lookups_for(session, [])
        by_slot = _by_slot(rows)
        kpis = _kpis(look, by_slot)
        chosen = kpi or kpis[0].code
        slot = next((s for s in by_slot if look.kpis[s].code == chosen), None)
        if slot is None:
            raise ProblemError(
                VALIDATION, errors=[FieldError(pointer="/kpi", detail="Choose one of the episode's KPIs")]
            )
        latest = await issue_repository.latest_day(session)
        last = group["ended_on"] or latest or group["started_on"]
        cells = sorted({each["cell_id"] for each in by_slot[slot]})
        series = await normalisation.kpi_across(
            session, (slot, look.kpis[slot].agg), cells, (last - timedelta(days=WINDOW_DAYS - 1), last)
        )
    normal = _normal(by_slot[slot])
    low, high = (None, None) if normal is None else (normal.low, normal.high)
    return EpisodeSeries(
        episode_id=episode_id,
        kpi=kpi_ref(look, slot),
        cell_count=len(cells),
        normal=normal,
        points=[
            SeriesPoint(
                day=each.day,
                value=each.value,
                low=low,
                high=high,
                coverage=None,
                missing_reason=missing(each.value),
            )
            for each in series
        ],
    )


def _normal(rows: list[RowMapping]) -> NormalRange | None:
    centre, low, high = middle(rows, "baseline"), middle(rows, "band_low"), middle(rows, "band_high")
    if centre is None or low is None or high is None:
        return None
    return NormalRange(median=centre, low=low, high=high)


# The episode reads: one episode with its KPIs and impact, and one KPI across its cells.
