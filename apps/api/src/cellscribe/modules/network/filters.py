from collections.abc import Sequence
from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.network import repository
from cellscribe.modules.network.common import Filter, GroupRef, KpiRef
from cellscribe.modules.network.repository import CellRow, GroupRow
from cellscribe.modules.network.squares import Pick
from cellscribe.modules.normalisation import service as normalisation


@dataclass(frozen=True)
class Filters:
    group: UUID | None = None
    bands: Sequence[str] = ()
    severities: Sequence[str] = ()
    kpi: str | None = None
    causes: Sequence[str] = ()


@dataclass(frozen=True)
class Resolved:
    group: GroupRow | None
    cells: list[CellRow]
    pick: Pick
    groups: list[GroupRow] = field(default_factory=list)
    ignored: list[Filter] = field(default_factory=list)


def group_ref(row: GroupRow | None) -> GroupRef | None:
    return (
        None if row is None else GroupRef.model_validate({"id": row.id, "name": row.name, "kind": row.kind})
    )


async def kpi_refs(session: AsyncSession) -> dict[str, KpiRef]:
    found = await normalisation.kpi_catalogue(session)
    return {
        each.name: KpiRef(code=each.code, name=each.name, unit=each.unit, better=each.better)
        for each in found
    }


async def resolve(session: AsyncSession, context: WorkspaceContext, given: Filters) -> Resolved:
    ignored: list[Filter] = []
    group = None
    if given.group is not None:
        found = await repository.groups(session, given.group)
        group = found[0] if found else None
        if group is None:
            ignored.append("group")
    known = set(await repository.bands(session))
    bands = [each for each in given.bands if each in known]
    if given.bands and not bands:
        ignored.append("band")
    refs = await kpi_refs(session)
    kpi = next((ref for ref in refs.values() if ref.code == given.kpi), None)
    if given.kpi is not None and kpi is None:
        ignored.append("kpi")
    if given.causes and not set(given.causes) & set(await analysis.cause_codes(context)):
        ignored.append("cause")
    cells = await repository.cells(session, None if group is None else group.cells, bands)
    pick = Pick(frozenset(given.severities), None if kpi is None else kpi.name, refs)
    return Resolved(group, cells, pick, await repository.groups(session), ignored)


# Reads a list's filters against the workspace: the group, bands and KPI that exist, and those to drop.
