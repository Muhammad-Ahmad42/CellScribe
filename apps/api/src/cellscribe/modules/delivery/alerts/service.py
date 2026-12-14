from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.alerts import repository
from cellscribe.modules.delivery.alerts.repository import RuleFields
from cellscribe.modules.delivery.alerts.schemas import Rule, RuleKpi, RulePage
from cellscribe.modules.delivery.problems import ALERT_RULE_EXISTS
from cellscribe.modules.delivery.sending.report_queue import usable_list
from cellscribe.modules.delivery.shared import (
    Option,
    WithheldAction,
    names,
    next_cursor,
    page_bounds,
    person,
    withheld_for,
)

MANAGE = Capability.SCHEDULES_MANAGE


def _error(pointer: str, detail: str, code: str | None = None) -> FieldError:
    return FieldError.model_validate({"pointer": pointer, "detail": detail, "code": code})


async def _problems(session: AsyncSession, found: RuleFields) -> list[FieldError]:
    errors: list[FieldError] = []
    if await catalogue_names.group_name(session, found.group_id) is None:
        errors.append(_error("/group_id", "is not a group of this workspace"))
    if found.slot not in await catalogue_names.kpis(session):
        errors.append(_error("/slot", "is not a KPI of this workspace", "unknown_kpi"))
    if not await usable_list(session, found.list_id):
        errors.append(_error("/recipient_list_id", "This list can't receive alerts", "list_not_usable"))
    return errors


async def _checked(session: AsyncSession, found: RuleFields, keep: UUID | None) -> None:
    errors = await _problems(session, found)
    if errors:
        raise ProblemError(VALIDATION, errors=errors)
    if await repository.exists(session, found, keep):
        raise ProblemError(ALERT_RULE_EXISTS, "A rule for this group, KPI and condition already exists.")


def _actions(context: WorkspaceContext, paused: bool) -> tuple[list[Any], list[WithheldAction]]:
    wanted = ("edit", "resume" if paused else "pause")
    if MANAGE not in context.capabilities:
        return [], [withheld_for(each, MANAGE) for each in wanted]
    return list(wanted), []


async def rule_view(
    session: AsyncSession, context: WorkspaceContext, row: dict[str, Any], known: Mapping[UUID, str]
) -> Rule:
    kpi = (await catalogue_names.kpis(session)).get(row["slot"])
    group = await catalogue_names.group_name(session, row["group_id"])
    allowed, withheld = _actions(context, row["paused_at"] is not None)
    return Rule(
        id=row["id"],
        group=Option(id=row["group_id"], name=group or "Removed group"),
        kpi=RuleKpi(slot=row["slot"], name=kpi.name if kpi else "Retired KPI", unit=kpi.unit if kpi else "-"),
        operator=row["operator"],
        threshold=row["threshold"],
        recipient_list=Option(id=row["recipient_list_id"], name=row["list_name"]),
        last_fired_at=row["last_fired_at"],
        paused_at=row["paused_at"],
        paused_by=person(known, row["paused_by"]),
        version=row["version"],
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


async def _view(session: AsyncSession, context: WorkspaceContext, rule_id: UUID) -> Rule:
    row = await repository.get(session, rule_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return await rule_view(session, context, row, await names(session))


async def create(session: AsyncSession, context: WorkspaceContext, found: RuleFields) -> Answer:
    await _checked(session, found, None)
    rule_id = uuid7()
    await repository.insert(session, rule_id, found)
    await delivery.audit(
        session, "alert_rule.created", f"delivery.alert_rule:{rule_id}", {"slot": found.slot}
    )
    shown = await _view(session, context, rule_id)
    return Answer(201, shown, {"ETag": etag(shown.version)})


async def update(
    session: AsyncSession, context: WorkspaceContext, rule_id: UUID, expected: IfMatch, body: dict[str, Any]
) -> Answer:
    row = await repository.get(session, rule_id, lock=True)
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row["version"])
    merged = {
        "group_id": row["group_id"],
        "slot": row["slot"],
        "operator": row["operator"],
        "threshold": row["threshold"],
        "recipient_list_id": row["recipient_list_id"],
        **body,
    }
    found = RuleFields(
        merged["group_id"],
        merged["slot"],
        merged["operator"],
        merged["threshold"],
        merged["recipient_list_id"],
    )
    await _checked(session, found, rule_id)
    await repository.update(session, rule_id, found)
    await delivery.audit(session, "alert_rule.updated", f"delivery.alert_rule:{rule_id}", {})
    shown = await _view(session, context, rule_id)
    return Answer(200, shown, {"ETag": etag(shown.version)})


async def switch(
    session: AsyncSession, context: WorkspaceContext, rule_id: UUID, expected: IfMatch, pause: bool
) -> Answer:
    row = await repository.get(session, rule_id, lock=True)
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, row["version"])
    if pause and row["paused_at"] is None:
        await repository.pause(session, rule_id)
    elif not pause and row["paused_at"] is not None:
        await repository.resume(session, rule_id)
    action = "paused" if pause else "resumed"
    await delivery.audit(session, f"alert_rule.{action}", f"delivery.alert_rule:{rule_id}", {})
    shown = await _view(session, context, rule_id)
    return Answer(200, shown, {"ETag": etag(shown.version)})


async def read_page(
    session: AsyncSession, context: WorkspaceContext, paging: tuple[str | None, int]
) -> RulePage:
    offset, limit = page_bounds(*paging)
    rows = await repository.page(session, offset, limit)
    known = await names(session)
    shown = [await rule_view(session, context, each, known) for each in rows[: paging[1]]]
    withheld = [] if MANAGE in context.capabilities else [withheld_for("create", MANAGE)]
    return RulePage(
        data=shown,
        next_cursor=next_cursor(offset, paging[1], len(rows)),
        total=await repository.total(session),
        withheld_actions=withheld,
    )


# Alert rules' rules: checked writes, one rule per group, KPI and direction, pause and resume.
