from sqlalchemy import RowMapping

from cellscribe.core.access.checks import flag_is_on
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.authz.roles import Role
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, ProblemError, ProblemExtras
from cellscribe.core.releases import FlagName
from cellscribe.modules.analysis.results import issue_repository
from cellscribe.modules.analysis.results.marks import stale_mark
from cellscribe.modules.analysis.results.names import Lookups, lookups_for
from cellscribe.modules.analysis.v1 import cell_store
from cellscribe.modules.analysis.v1.cell_schemas import CellDetail, CellOpenIssue, CellSite
from cellscribe.modules.analysis.v1.cell_states import states_on
from cellscribe.modules.analysis.v1.shared import GroupBrief
from cellscribe.modules.analysis.v1.worklist_rows import kpi_ref, missing
from cellscribe.modules.normalisation import service as normalisation

NOT_ASSIGNED = "A field engineer opens only the cells of a visit assigned to them."


def _open(row: RowMapping, look: Lookups) -> CellOpenIssue:
    return CellOpenIssue(
        id=row["id"],
        kpi=kpi_ref(look, row["slot"]),
        value=row["value"],
        normal=row["baseline"],
        missing_reason=missing(row["value"]),
        severity=row["severity"],
    )


def refuse_unassigned(context: WorkspaceContext) -> None:
    if context.role is Role.FIELD_ENGINEER:
        roles = tuple(required_roles_text(Capability.CELLS_READ))
        raise ProblemError(FORBIDDEN, NOT_ASSIGNED, extras=ProblemExtras(required_roles=roles))


async def get_cell(context: WorkspaceContext, cell_id: int) -> CellDetail:
    refuse_unassigned(context)
    async with context.transaction() as session:
        full = await normalisation.cell_full(session, cell_id)
        if full is None:
            raise ProblemError(NOT_FOUND)
        day = await issue_repository.latest_day(session)
        state = (await states_on(session, day, [cell_id]))[cell_id]
        listed = Capability.ISSUES_READ in context.capabilities
        rows = await cell_store.day_issues(session, day, [cell_id]) if listed and day else []
        look = await lookups_for(session, [])
        groups = await normalisation.groups_of(session, [cell_id])
        stale = await stale_mark(session)
    site = full.site
    hourly = flag_is_on(FlagName.HOURLY_DATA, context.overrides)
    return CellDetail(
        id=full.id,
        name=full.name,
        rat=full.rat,
        band=full.band,
        sector=full.sector,
        pci=full.pci,
        azimuth_deg=full.azimuth_deg,
        site=None if site is None else CellSite(id=site.id, code=site.code, lat=site.lat, lon=site.lon),
        groups=[GroupBrief(id=each.id, name=each.name, kind=each.kind) for each in groups],
        first_seen=full.first_seen,
        last_seen=full.last_seen,
        state=state,
        as_of_day=day,
        granularity="hourly" if hourly else "daily",
        open_issues=[_open(each, look) for each in rows] if listed else None,
        stale=stale,
        version=full.version,
    )


# The getCell read: one cell with its site, groups, its state on the latest analysed day and its issues.
