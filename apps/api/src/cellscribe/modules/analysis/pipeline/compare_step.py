from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.engine.compare import KpiView, compare
from cellscribe.modules.analysis.engine.constants import MIN_BASELINE_DAYS
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.pipeline.outcome import StepOutcome, kpi_view
from cellscribe.modules.analysis.store import issues
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.texts import baseline_days_warning
from cellscribe.modules.normalisation import service as norm


def needed_slots(chosen: list[KpiView], impacts: dict[int, norm.KpiImpact]) -> list[int]:
    slots = {each.slot for each in chosen}
    for each in chosen:
        if each.weight_slot is not None:
            slots.add(each.weight_slot)
        found = impacts.get(each.slot)
        if found is not None and found.users_slot is not None:
            slots.add(found.users_slot)
    return sorted(slots)


async def compare_baselines(session: AsyncSession, run: RunRow) -> StepOutcome:
    scope = run.scope
    chosen = [
        kpi_view(each)
        for each in await norm.kpi_catalogue(session)
        if scope.kpi_slots is None or each.slot in scope.kpi_slots
    ]
    impacts = await norm.kpi_impacts(session)
    values = await norm.day_values(session, run.day, needed_slots(chosen, impacts), scope.cell_ids)
    values = [each for each in values if each.cell_id not in scope.excluded_cell_ids]
    cells = [each.cell_id for each in values]
    baselines = await norm.baselines_for_day(session, run.day, [each.slot for each in chosen], cells)
    found = compare(values, baselines, chosen, impacts)
    await issues.clear_results(session, run.id, run.day)
    await issues.insert_issues(session, run.id, run.day, found)
    await store.set_cell_count(session, run.id, len(cells))
    few = {cell for (cell, _), each in baselines.items() if each.days_used < MIN_BASELINE_DAYS}
    warnings = [{"code": "baseline_days", "count": len(few), "text": baseline_days_warning(len(few))}]
    return StepOutcome(warnings=warnings if few else [])


# The compare_baselines step: detect issues against each cell's normal and write them, ranked by impact.
