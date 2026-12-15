from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis import catalogue
from cellscribe.modules.analysis.engine.bayes import Model
from cellscribe.modules.analysis.engine.blend import blend
from cellscribe.modules.analysis.engine.causes import CauseCandidate, candidates_for
from cellscribe.modules.analysis.engine.detect import deviation_z
from cellscribe.modules.analysis.engine.levels import levels_of
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.pipeline.features import readings_by_cell, wanted_codes
from cellscribe.modules.analysis.pipeline.outcome import StepOutcome
from cellscribe.modules.analysis.store import issues
from cellscribe.modules.analysis.store import model as model_store
from cellscribe.modules.normalisation import service as norm

__all__ = ["match_signatures", "readings_by_cell", "wanted_codes"]


async def match_signatures(session: AsyncSession, run: RunRow) -> StepOutcome:
    rows = [each for each in await issues.issues_of(session, run.id) if not each.not_enough_data]
    signatures = await catalogue.signatures(session)
    by_family = await catalogue.causes_by_family(session)
    family_of = {code: family for family, codes in by_family.items() for code in codes}
    stored = await model_store.load(session)
    model = stored.model if stored is not None else Model()
    kpis = {each.slot: each for each in await norm.kpi_catalogue(session)}
    wanted = wanted_codes(signatures)
    codes = {slot: each.code for slot, each in kpis.items() if each.code in wanted}
    cells = sorted({each.cell_id for each in rows})
    values = await norm.day_values(session, run.day, list(codes), cells)
    baselines = await norm.baselines_for_day(session, run.day, list(codes), cells)
    readings = readings_by_cell(values, baselines, codes)
    found: dict[UUID, list[CauseCandidate]] = {}
    for each in rows:
        kpi = kpis[each.slot]
        z = deviation_z(each.gap, each.band_low, each.band_high, kpi.better)
        seen = readings.get(each.cell_id, {})
        by_rules = candidates_for(kpi.code, z, signatures, seen, by_family)
        found[each.id] = blend(by_rules, model, levels_of(seen), family_of)
    await issues.replace_causes(session, run.id, found)
    return StepOutcome()


# The match_signatures step: fault signatures first; once the cause model has enough labels it joins in.
