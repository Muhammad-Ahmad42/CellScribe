from collections.abc import Mapping, Sequence
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.engine import severity
from cellscribe.modules.analysis.engine.constants import LOWEST_ISSUES, LOWEST_MAX_DAYS
from cellscribe.modules.analysis.engine.groups import GroupItem, fold
from cellscribe.modules.analysis.engine.lowest import lowest_in_days
from cellscribe.modules.analysis.models import CauseRow, IssueRow, RunRow
from cellscribe.modules.analysis.pipeline.link_step import episode_days, link_episodes
from cellscribe.modules.analysis.pipeline.outcome import StepOutcome
from cellscribe.modules.analysis.store import episodes, issues
from cellscribe.modules.analysis.texts import group_name
from cellscribe.modules.normalisation import service as norm


def top_causes(rows: Sequence[CauseRow]) -> dict[UUID, CauseRow]:
    return {each.issue_id: each for each in rows if each.rank == 1}


async def lowest_for(
    session: AsyncSession, day: date, rows: Sequence[IssueRow], better: Mapping[int, str]
) -> dict[UUID, int | None]:
    found: dict[UUID, int | None] = {}
    first = day - timedelta(days=LOWEST_MAX_DAYS)
    for each in rows[:LOWEST_ISSUES]:
        series = await norm.cell_series(session, each.cell_id, each.slot, first, day - timedelta(days=1))
        prior = [(point.day, point.value) for point in series]
        found[each.id] = lowest_in_days(day, each.value, better[each.slot], prior)
    return found


async def make_groups(
    session: AsyncSession,
    run: RunRow,
    rows: Sequence[IssueRow],
    causes: Mapping[UUID, CauseRow],
    began: Mapping[UUID, date],
) -> dict[UUID, UUID]:
    names = await norm.cell_names(session, sorted({each.cell_id for each in rows}))
    items = []
    for each in rows:
        top = causes.get(each.id)
        if top is None:
            continue
        found = names.get(each.cell_id)
        site = str(found.site_id) if found is not None and found.site_id else f"cell:{each.cell_id}"
        key = str(top.signature_id or top.family)
        items.append(
            GroupItem(
                each.id,
                each.cell_id,
                site,
                each.slot,
                each.severity,
                each.impact,
                key,
                top.family,
                began[each.id],
            )
        )
    assigned: dict[UUID, UUID] = {}
    for folded in fold(items):
        group = await episodes.insert_group(
            session, run, group_name(folded.family, folded.site_count), folded
        )
        assigned.update(dict.fromkeys(folded.issue_ids, group))
    return assigned


async def rank_impact(session: AsyncSession, run: RunRow) -> StepOutcome:
    await issues.reset_groups(session, run.id)
    rows = await issues.issues_of(session, run.id)
    better = {each.slot: each.better for each in await norm.kpi_catalogue(session)}
    episode_of = await link_episodes(
        session, run.day, rows, {slot: b == "higher" for slot, b in better.items()}
    )
    started = await episodes.started_on_of(session, sorted(set(episode_of.values())))
    causes = top_causes(await issues.causes_of(session, run.id))
    began = {each.id: started[episode_of[each.id]] for each in rows}
    groups = await make_groups(session, run, rows, causes, began)
    lowest = await lowest_for(session, run.day, rows, better)
    updates = []
    for each in rows:
        days = episode_days(run.day, began[each.id])
        level, reason = severity.escalate(
            each.severity, each.severity_reason or "moderate_deviation", each.rank, days, each.not_enough_data
        )
        updates.append(
            {
                "id": each.id,
                "rank": each.rank,
                "severity": level,
                "reason": reason,
                "episode": episode_of[each.id],
                "group": groups.get(each.id),
                "lowest": lowest.get(each.id),
            }
        )
    await issues.update_issues(session, updates)
    await episodes.set_episode_groups(session, {episode_of[each.id]: groups.get(each.id) for each in rows})
    return StepOutcome(figure={"value": len(rows), "of": None, "unit": "issues"})


# The rank_impact step: link episodes, raise severities, fold groups, record the lowest-in-days.
