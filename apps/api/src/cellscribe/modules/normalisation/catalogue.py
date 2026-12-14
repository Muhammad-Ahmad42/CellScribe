from dataclasses import replace
from typing import cast
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import etag, require_match
from cellscribe.core.idempotency.service import Answer, run_once
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.normalisation import catalogue_repository as repository
from cellscribe.modules.normalisation.catalogue_repository import DefinitionRow
from cellscribe.modules.normalisation.catalogue_schemas import (
    Group,
    GroupKind,
    GroupPage,
    Kpi,
    KpiPage,
    KpiSetting,
    KpiSettingPage,
    KpiSettingUpdate,
)
from cellscribe.modules.normalisation.kpi_rules import check_setting, formula_changed
from cellscribe.modules.normalisation.settings_common import audit, enqueue
from cellscribe.modules.normalisation.settings_cursors import decode_cursor, encode_cursor
from cellscribe.modules.normalisation.settings_guard import WriteGuard
from cellscribe.modules.normalisation.settings_schemas import withheld

RECOMPUTE = "map_recompute"
NOT_ALLOWED = "Your role can't change KPI limits."
NOT_NULL = "can't be empty"


def _setting(row: DefinitionRow) -> KpiSetting:
    return KpiSetting.model_validate(row, from_attributes=True)


async def kpi_catalogue(session: AsyncSession, with_retired: bool = False) -> list[KpiSetting]:
    rows = await repository.read_settings(session, None, None, retired=with_retired)
    return [_setting(row) for row in rows]


async def list_kpis(context: WorkspaceContext, cursor: str | None, limit: int) -> KpiPage:
    after = decode_cursor(cursor, (int,))
    async with context.transaction() as session:
        rows = await repository.read_settings(
            session, cast(int | None, after[0] if after else None), limit + 1
        )
    shown = rows[:limit]
    more = encode_cursor(shown[-1].slot) if len(rows) > limit else None
    return KpiPage(data=[Kpi.model_validate(row, from_attributes=True) for row in shown], next_cursor=more)


async def list_kpi_settings(context: WorkspaceContext, cursor: str | None, limit: int) -> KpiSettingPage:
    after = decode_cursor(cursor, (int,))
    async with context.transaction() as session:
        rows = await repository.read_settings(
            session, cast(int | None, after[0] if after else None), limit + 1
        )
    shown = rows[:limit]
    more = encode_cursor(shown[-1].slot) if len(rows) > limit else None
    held = (
        []
        if Capability.KPIS_MANAGE in context.capabilities
        else [withheld("edit", Capability.KPIS_MANAGE, NOT_ALLOWED)]
    )
    return KpiSettingPage(data=[_setting(row) for row in shown], next_cursor=more, withheld_actions=held)


async def list_groups(context: WorkspaceContext, cursor: str | None, limit: int) -> GroupPage:
    after = decode_cursor(cursor, (int, str, str))
    position = None if after is None else (int(after[0]), str(after[1]), _uuid(str(after[2])))
    async with context.transaction() as session:
        rows = await repository.read_groups(session, position, limit + 1)
    shown = rows[:limit]
    last = shown[-1] if len(rows) > limit else None
    more = encode_cursor(last.rank, last.name, str(last.id)) if last else None
    data = [Group(id=r.id, kind=cast(GroupKind, r.kind), name=r.name, cell_count=r.cell_count) for r in shown]
    return GroupPage(data=data, next_cursor=more)


def _uuid(raw: str) -> UUID:
    try:
        return UUID(raw)
    except ValueError as error:
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")]
        ) from error


def _merged(old: DefinitionRow, update: KpiSettingUpdate) -> DefinitionRow:
    given = {name: getattr(update, name) for name in update.model_fields_set}
    return replace(old, **given)


def _refuse_nulls(update: KpiSettingUpdate) -> None:
    named = [name for name in ("better", "agg") if name in update.model_fields_set]
    errors = [
        FieldError(pointer=f"/{name}", detail=NOT_NULL) for name in named if getattr(update, name) is None
    ]
    if errors:
        raise ProblemError(VALIDATION, errors=errors)


def _audit_detail(old: DefinitionRow, new: DefinitionRow) -> dict[str, object]:
    names = ("target", "alarm_at", "better", "agg", "weight_slot")
    return {
        "slot": old.slot,
        "old": {name: getattr(old, name) for name in names} | {"version": old.version},
        "new": {name: getattr(new, name) for name in names} | {"version": old.version + 1},
    }


async def _apply(session: AsyncSession, old: DefinitionRow, new: DefinitionRow) -> DefinitionRow:
    await repository.change_definition(session, old.slot, new)
    version = old.version + 1
    if formula_changed(old, new):
        await enqueue(
            session, RECOMPUTE, {"slot": old.slot, "version": version}, f"{RECOMPUTE}:{old.slot}:{version}"
        )
    await audit(session, "kpi.updated", f"kpi.definition:{old.slot}", _audit_detail(old, new))
    return replace(new, version=version)


async def update_kpi_setting(
    context: WorkspaceContext, guard: WriteGuard, slot: int, update: KpiSettingUpdate
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        if not await repository.lock_definition(session, slot):
            raise ProblemError(NOT_FOUND)
        (old,) = await repository.read_settings(session, None, 1, slot)
        require_match(guard.expected, old.version)
        _refuse_nulls(update)
        new = _merged(old, update)
        errors = check_setting(new, update.model_fields_set, await repository.live_slots(session))
        if errors:
            raise ProblemError(VALIDATION, errors=errors)
        if new != old:
            new = await _apply(session, old, new)
        return Answer(200, _setting(new), {"ETag": etag(new.version)})

    return await run_once(context, guard.asked, work)


# The catalogue: KPIs and their settings, P73's update under If-Match, and the cell groups.
