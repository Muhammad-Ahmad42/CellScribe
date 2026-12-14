from datetime import UTC, datetime, time
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.core.zones import zone_on
from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.schedules import repository, views
from cellscribe.modules.delivery.schedules.repository import Fields
from cellscribe.modules.delivery.schedules.schemas import Schedule, SchedulePage
from cellscribe.modules.delivery.schedules.timing import next_due
from cellscribe.modules.delivery.sending.report_queue import usable_list
from cellscribe.modules.delivery.shared import names, next_cursor, page_bounds, withheld_for
from cellscribe.modules.intake.service import one_source

DAYS = {"daily": (False, False), "weekly": (True, False), "monthly": (False, True)}


def _error(pointer: str, detail: str, code: str | None = None) -> FieldError:
    return FieldError.model_validate({"pointer": pointer, "detail": detail, "code": code})


async def _problems(
    session: AsyncSession, context: WorkspaceContext, found: dict[str, Any]
) -> list[FieldError]:
    errors: list[FieldError] = []
    weekly, monthly = DAYS[found["cadence"]]
    if (found["weekday"] is not None) != weekly:
        errors.append(_error("/weekday", "is needed for a weekly schedule and only then"))
    if (found["month_day"] is not None) != monthly:
        errors.append(_error("/month_day", "is needed for a monthly schedule and only then"))
    if not await usable_list(session, found["list_id"]):
        errors.append(_error("/recipient_list_id", "This list can't receive reports", "list_not_usable"))
    for index, group in enumerate(found["group_ids"] or []):
        if await catalogue_names.group_name(session, group) is None:
            errors.append(_error(f"/group_ids/{index}", "is not a group of this workspace"))
    known = await catalogue_names.kpis(session)
    for index, slot in enumerate(found["kpi_slots"] or []):
        if slot not in known:
            errors.append(_error(f"/kpi_slots/{index}", "is not a KPI of this workspace", "unknown_kpi"))
    for index, source in enumerate(found["wait_source_ids"]):
        try:
            await one_source(session, context, source)
        except ProblemError:
            errors.append(_error(f"/wait_source_ids/{index}", "is not a source of this workspace"))
    return errors


async def _fields(session: AsyncSession, found: dict[str, Any]) -> Fields:
    clock = time.fromisoformat(found["at_local"])
    now = datetime.now(UTC)
    zone = await zone_on(session, now.date())
    due = next_due(found["cadence"], clock, (found["weekday"], found["month_day"]), zone, now)
    scope = {
        "groups": [str(each) for each in found["group_ids"]] if found["group_ids"] else "all",
        "kpis": list(found["kpi_slots"]) if found["kpi_slots"] else "all",
    }
    return Fields(
        found["name"].strip(),
        found["cadence"],
        clock,
        found["weekday"],
        found["month_day"],
        scope,
        found["list_id"],
        found["formats"],
        found["pdf_theme"],
        found["wait_source_ids"],
        found["wait_minutes"],
        due,
    )


def _asked(body: dict[str, Any]) -> dict[str, Any]:
    return {**body, "list_id": body["recipient_list_id"]}


def _current(row: dict[str, Any]) -> dict[str, Any]:
    scope = row["scope"]
    groups = None if scope.get("groups") == "all" else [UUID(str(each)) for each in scope["groups"]]
    kpis = None if scope.get("kpis") == "all" else list(scope["kpis"])
    return {
        "name": row["name"],
        "cadence": row["cadence"],
        "at_local": row["at_local"].strftime("%H:%M"),
        "weekday": row["weekday"],
        "month_day": row["month_day"],
        "group_ids": groups,
        "kpi_slots": kpis,
        "recipient_list_id": row["recipient_list_id"],
        "formats": list(row["formats"]),
        "pdf_theme": row["pdf_theme"],
        "wait_source_ids": list(row["waits_for"]),
        "wait_minutes": row["wait_minutes"],
    }


async def _checked(session: AsyncSession, context: WorkspaceContext, body: dict[str, Any]) -> Fields:
    found = _asked(body)
    errors = await _problems(session, context, found)
    if errors:
        raise ProblemError(VALIDATION, errors=errors)
    return await _fields(session, found)


async def _view(session: AsyncSession, context: WorkspaceContext, schedule_id: UUID) -> Schedule:
    row = await repository.get(session, schedule_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return await views.schedule_view(session, context, row, await names(session))


async def create(session: AsyncSession, context: WorkspaceContext, body: dict[str, Any]) -> Answer:
    found = await _checked(session, context, body)
    schedule_id = uuid7()
    await repository.insert(session, schedule_id, found)
    await delivery.audit(
        session, "schedule.created", f"delivery.schedule:{schedule_id}", {"cadence": found.cadence}
    )
    shown = await _view(session, context, schedule_id)
    return Answer(201, shown, {"ETag": etag(shown.version)})


async def update(
    session: AsyncSession,
    context: WorkspaceContext,
    schedule_id: UUID,
    expected: IfMatch,
    body: dict[str, Any],
) -> Answer:
    row = await repository.get(session, schedule_id, lock=True)
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row["version"])
    found = await _checked(session, context, {**_current(row), **body})
    await repository.update(session, schedule_id, found)
    await delivery.audit(session, "schedule.updated", f"delivery.schedule:{schedule_id}", {})
    shown = await _view(session, context, schedule_id)
    return Answer(200, shown, {"ETag": etag(shown.version)})


async def switch(
    session: AsyncSession, context: WorkspaceContext, schedule_id: UUID, expected: IfMatch, pause: bool
) -> Answer:
    row = await repository.get(session, schedule_id, lock=True)
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row["version"])
    if pause and row["paused_at"] is None:
        await repository.pause(session, schedule_id)
    elif not pause and row["paused_at"] is not None:
        found = await _fields(session, _asked(_current(row)))
        await repository.resume(session, schedule_id, found.due or datetime.now(UTC))
    await delivery.audit(
        session, f"schedule.{'paused' if pause else 'resumed'}", f"delivery.schedule:{schedule_id}", {}
    )
    shown = await _view(session, context, schedule_id)
    return Answer(200, shown, {"ETag": etag(shown.version)})


async def read_page(
    session: AsyncSession, context: WorkspaceContext, paging: tuple[str | None, int]
) -> SchedulePage:
    offset, limit = page_bounds(*paging)
    rows = await repository.page(session, offset, limit)
    known = await names(session)
    shown = [await views.schedule_view(session, context, each, known) for each in rows[: paging[1]]]
    manage = Capability.SCHEDULES_MANAGE
    withheld = [] if manage in context.capabilities else [withheld_for("create", manage)]
    return SchedulePage(
        data=shown,
        next_cursor=next_cursor(offset, paging[1], len(rows)),
        total=await repository.total(session),
        withheld_actions=withheld,
    )


# Schedules' rules: checked writes with the next due time in the workspace zone, pause and resume.
