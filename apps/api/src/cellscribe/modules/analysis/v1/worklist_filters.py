from dataclasses import dataclass, field
from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.results import signature_repository
from cellscribe.modules.analysis.results.cause_names import cause_names
from cellscribe.modules.analysis.v1.shared import GroupBrief
from cellscribe.modules.analysis.v1.worklist_schemas import IgnoredFilter, SignatureChip
from cellscribe.modules.normalisation import service as normalisation


@dataclass(frozen=True)
class WorklistQuery:
    day: date | None
    sort: str
    q: str | None
    signature: UUID | None
    group: UUID | None
    bands: list[str]
    severities: list[str]
    kpi: str | None
    causes: list[str]
    limit: int
    cursor: str | None


@dataclass
class Plan:
    cells: list[int] | None = None
    severities: list[str] | None = None
    slot: int | None = None
    causes: list[str] | None = None
    signature: UUID | None = None
    ignored: list[IgnoredFilter] = field(default_factory=list)
    group: GroupBrief | None = None
    signature_ref: SignatureChip | None = None


def _meet(left: list[int] | None, right: list[int] | None) -> list[int] | None:
    if left is None or right is None:
        return left if right is None else right
    return sorted(set(left) & set(right))


async def _cells(session: AsyncSession, query: WorklistQuery, plan: Plan) -> None:
    by_group: list[int] | None = None
    if query.group is not None:
        info = await normalisation.group_info(session, query.group)
        found = await normalisation.group_cells(session, query.group)
        if info is None or found is None:
            plan.ignored.append("group")
        else:
            plan.group = GroupBrief(id=info.id, name=info.name, kind=info.kind)
            by_group = list(found.cells)
    use = []
    if query.bands:
        known = await normalisation.known_bands(session)
        use = [each for each in query.bands if each in known]
        if not use:
            plan.ignored.append("band")
    matched = None
    if query.q or use:
        matched = await normalisation.cells_matching(session, query.q, use)
    plan.cells = _meet(by_group, matched)


async def _kinds(session: AsyncSession, query: WorklistQuery, plan: Plan) -> None:
    if query.kpi is not None:
        slots = {
            each.code: each.slot for each in await normalisation.kpi_catalogue(session, with_retired=True)
        }
        plan.slot = slots.get(query.kpi)
        if plan.slot is None:
            plan.ignored.append("kpi")
    if query.causes:
        known = await cause_names(session)
        plan.causes = [each for each in query.causes if each in known] or None
        if plan.causes is None:
            plan.ignored.append("cause")
    if query.signature is not None:
        found = await signature_repository.one_signature(session, query.signature)
        if found is None:
            plan.ignored.append("signature")
        else:
            plan.signature = query.signature
            plan.signature_ref = SignatureChip(id=found["id"], family=found["family"], name=found["name"])


async def resolve(session: AsyncSession, query: WorklistQuery) -> Plan:
    plan = Plan(severities=query.severities or None)
    await _cells(session, query, plan)
    await _kinds(session, query, plan)
    return plan


# The worklist's filters in force: the cells they allow, the KPI, causes, signature and what matched nothing.
