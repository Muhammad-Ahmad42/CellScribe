from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import ProblemError
from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.delivery.schedules import repository
from cellscribe.modules.delivery.schedules.schemas import GroupRef, KpiRef, LastReport, Schedule, Scope
from cellscribe.modules.delivery.shared import Option, WithheldAction, person, withheld_for
from cellscribe.modules.intake.service import one_source

MANAGE = Capability.SCHEDULES_MANAGE


async def scope_view(session: AsyncSession, scope: Mapping[str, Any]) -> Scope:
    groups: Any = "all"
    if scope.get("groups") != "all":
        found = [
            (each, await catalogue_names.group_name(session, UUID(str(each)))) for each in scope["groups"]
        ]
        groups = [GroupRef(id=UUID(str(each)), name=name) for each, name in found if name]
    kpis: Any = "all"
    if scope.get("kpis") != "all":
        known = await catalogue_names.kpis(session)
        kpis = [
            KpiRef(slot=int(each), name=known[int(each)].name) for each in scope["kpis"] if int(each) in known
        ]
    return Scope(groups=groups or "all", kpis=kpis or "all")


async def sources(session: AsyncSession, context: WorkspaceContext, ids: list[UUID]) -> list[Option]:
    found: list[Option] = []
    for each in ids:
        try:
            shown = await one_source(session, context, each)
        except ProblemError:
            continue
        found.append(Option(id=each, name=shown.name))
    return found


def actions(context: WorkspaceContext, paused: bool) -> tuple[list[Any], list[WithheldAction]]:
    if MANAGE not in context.capabilities:
        return [], [withheld_for(each, MANAGE) for each in ("edit", "resume" if paused else "pause")]
    return ["edit", "resume" if paused else "pause"], []


async def schedule_view(
    session: AsyncSession, context: WorkspaceContext, row: Mapping[str, Any], known: Mapping[UUID, str]
) -> Schedule:
    last = await repository.last_report(session, row["id"])
    allowed, withheld = actions(context, row["paused_at"] is not None)
    return Schedule(
        id=row["id"],
        name=row["name"],
        cadence=row["cadence"],
        at_local=row["at_local"].strftime("%H:%M"),
        weekday=row["weekday"],
        month_day=row["month_day"],
        scope=await scope_view(session, row["scope"]),
        recipient_list=Option(id=row["recipient_list_id"], name=row["list_name"]),
        formats=list(row["formats"]),
        pdf_theme=row["pdf_theme"],
        wait_sources=await sources(session, context, list(row["waits_for"])),
        wait_minutes=row["wait_minutes"],
        next_due_at=row["next_due_at"],
        paused_at=row["paused_at"],
        paused_by=person(known, row["paused_by"]),
        last_report=None if last is None else LastReport(id=last["id"], sent_at=last["sent_at"]),
        version=row["version"],
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


# Composing the contract's schedule from its row, the catalogue's names and the sources.
