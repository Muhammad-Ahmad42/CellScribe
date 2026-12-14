from uuid import UUID

from sqlalchemy import RowMapping

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.modules.analysis.results import cursors
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.v1 import episode_store
from cellscribe.modules.analysis.v1.episode_schemas import EpisodeCell, EpisodeCellPage
from cellscribe.modules.analysis.v1.episode_service import group_row
from cellscribe.modules.analysis.v1.shared import IssueCell, WithheldAction
from cellscribe.modules.analysis.v1.worklist_rows import impact_of, kpi_ref, missing


def _withheld(context: WorkspaceContext) -> list[WithheldAction]:
    if Capability.CELLS_READ in context.capabilities:
        return []
    roles = list(required_roles_text(Capability.CELLS_READ))
    reason = f"Opening a cell needs the {' or '.join(roles)} role."
    return [
        WithheldAction(action="open_cell", code="missing_capability", reason=reason, required_roles=roles)
    ]


def _cell(row: RowMapping, look: Lookups) -> EpisodeCell:
    cell = look.cells[row["cell_id"]]
    count, unit = impact_of(look, [row])
    return EpisodeCell(
        issue_id=row["id"],
        cell=IssueCell(id=cell.id, name=cell.name, site=cell.site_code, sector=cell.sector, band=cell.band),
        kpi=kpi_ref(look, row["slot"]),
        value=row["value"],
        normal=row["baseline"],
        missing_reason=missing(row["value"]),
        impact_count=count,
        impact_unit=unit,
        severity=row["severity"],
    )


async def episode_cells(
    context: WorkspaceContext, episode_id: UUID, cursor: str | None, limit: int
) -> EpisodeCellPage:
    found = cursors.decode(cursor, {"o"})
    start = 0 if found is None else cursors.whole(found, "o")
    async with context.transaction() as session:
        await group_row(session, episode_id)
        total = await episode_store.member_total(session, episode_id)
        rows = await episode_store.member_page(session, episode_id, start, limit)
        look = await lookups_for(session, [each["cell_id"] for each in rows])
    more = cursors.encode({"o": start + limit}) if start + limit < total else None
    return EpisodeCellPage(
        data=[_cell(each, look) for each in rows],
        next_cursor=more,
        total=total,
        withheld_actions=_withheld(context),
    )


# The episode cells read: a page of the cells an episode touched, ranked by impact.
