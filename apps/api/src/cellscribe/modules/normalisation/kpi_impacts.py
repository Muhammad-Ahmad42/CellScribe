from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation.analysis_types import ImpactUnit, KpiImpact

IMPACTS = text(
    "SELECT slot, impact_unit, attempt_noun, user_note, users_slot FROM kpi.definition "
    "WHERE workspace_id = core.current_workspace() AND retired_at IS NULL ORDER BY slot"
)
UNITS: tuple[ImpactUnit, ...] = ("failed", "drops", "users")


def _unit(found: object) -> ImpactUnit | None:
    return next((unit for unit in UNITS if unit == found), None)


async def kpi_impacts(session: AsyncSession) -> dict[int, KpiImpact]:
    rows = (await session.execute(IMPACTS)).all()
    return {
        int(row.slot): KpiImpact(
            int(row.slot),
            _unit(row.impact_unit),
            row.attempt_noun,
            row.user_note,
            None if row.users_slot is None else int(row.users_slot),
        )
        for row in rows
    }


# Each KPI's impact fields (what an issue counts, its noun and the users KPI), by slot, for analysis.
