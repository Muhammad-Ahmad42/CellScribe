from collections.abc import Mapping, Sequence
from dataclasses import dataclass, replace
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.service import WorstCell
from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.normalisation import service as normalisation


@dataclass(frozen=True)
class Scope:
    cells: frozenset[int] | None = None
    kpis: frozenset[str] | None = None


async def load_scope(session: AsyncSession, raw: Mapping[str, Any] | None) -> Scope:
    found = raw or {}
    cells: set[int] | None = None
    if found.get("kind") == "groups":
        cells = set()
        for group in found.get("group_ids") or []:
            known = await normalisation.group_cells(session, UUID(str(group)))
            cells |= set(known.cells) if known is not None else set()
    kpis: set[str] | None = None
    if found.get("kpi_slots"):
        names = await catalogue_names.kpis(session)
        kpis = {names[int(slot)].name for slot in found["kpi_slots"] if int(slot) in names}
    return Scope(None if cells is None else frozenset(cells), None if kpis is None else frozenset(kpis))


def apply(rows: Sequence[WorstCell], scope: Scope) -> list[WorstCell]:
    kept = [
        each
        for each in rows
        if (scope.cells is None or each.cell_id in scope.cells)
        and (scope.kpis is None or each.kpi_name in scope.kpis)
    ]
    return [replace(each, rank=number) for number, each in enumerate(kept, 1)]


# A report's scope applied to a day's issue rows: the cells of its groups and the KPIs it names, ranked again.
