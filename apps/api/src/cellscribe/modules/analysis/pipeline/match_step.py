from collections.abc import Mapping, Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis import catalogue
from cellscribe.modules.analysis.engine.causes import CauseCandidate, SignatureView, candidates_for
from cellscribe.modules.analysis.engine.detect import deviation_z
from cellscribe.modules.analysis.engine.rules import Reading
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.pipeline.outcome import StepOutcome
from cellscribe.modules.analysis.store import issues
from cellscribe.modules.normalisation import service as norm


def readings_by_cell(
    values: Sequence[norm.CellValues],
    baselines: Mapping[tuple[int, int], norm.Baseline],
    codes: Mapping[int, str],
) -> dict[int, dict[str, Reading]]:
    found: dict[int, dict[str, Reading]] = {}
    for cell in values:
        found[cell.cell_id] = {
            code: Reading(
                cell.slots[slot].val if slot in cell.slots else None,
                baselines[(cell.cell_id, slot)].median if (cell.cell_id, slot) in baselines else None,
            )
            for slot, code in codes.items()
        }
    return found


def wanted_codes(signatures: Sequence[SignatureView]) -> set[str]:
    return {each.kpi for sig in signatures for each in sig.rule.conditions}


async def match_signatures(session: AsyncSession, run: RunRow) -> StepOutcome:
    rows = [each for each in await issues.issues_of(session, run.id) if not each.not_enough_data]
    signatures = await catalogue.signatures(session)
    by_family = await catalogue.causes_by_family(session)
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
        found[each.id] = candidates_for(kpi.code, z, signatures, readings.get(each.cell_id, {}), by_family)
    await issues.replace_causes(session, run.id, found)
    return StepOutcome()


# The match_signatures step: evaluate each fault signature on an issue's cell and keep the causes it supports.
