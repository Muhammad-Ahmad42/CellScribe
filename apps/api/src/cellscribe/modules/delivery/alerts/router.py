from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.delivery.alerts import service
from cellscribe.modules.delivery.alerts.repository import RuleFields
from cellscribe.modules.delivery.alerts.schemas import Rule, RuleCreate, RulePage, RuleUpdate

router = APIRouter(tags=["reports"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.SCHEDULES_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.SCHEDULES_MANAGE))]
Key = Annotated[RequestKey, Depends(request_key)]
Match = Annotated[IfMatch, Depends(if_match)]
RuleId = Annotated[UUID, Path(alias="ruleId", description="The alert rule's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/alert-rules",
    operation_id="listAlertRules",
    response_model=RulePage,
    summary="List the workspace's alert rules",
    description="Active rules first, then paused ones. Needs schedules.read.",
)
async def list_rules(context: Reader, limit: Limit = 50, cursor: Cursor = None) -> RulePage:
    async with context.transaction() as session:
        return await service.read_page(session, context, (cursor, limit))


@router.post(
    "/alert-rules",
    operation_id="createAlertRule",
    response_model=Rule,
    status_code=201,
    summary="Create an alert rule",
    description="One rule for a group, a KPI and a direction. Needs schedules.manage.",
)
async def create_rule(context: Manager, asked: Key, body: RuleCreate) -> JSONResponse:
    found = RuleFields(body.group_id, body.slot, body.operator, body.threshold, body.recipient_list_id)

    async def work(session: AsyncSession) -> Answer:
        return await service.create(session, context, found)

    return await run_once(context, asked, work)


@router.patch(
    "/alert-rules/{ruleId}",
    operation_id="updateAlertRule",
    response_model=Rule,
    summary="Change an alert rule",
    description="Only the fields sent change, and the rule's crossing state resets. Needs schedules.manage.",
)
async def update_rule(
    context: Manager, rule_id: RuleId, body: RuleUpdate, expected: Match, asked: Key
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.update(session, context, rule_id, expected, body.model_dump(exclude_unset=True))

    return await run_once(context, asked, work)


@router.post(
    "/alert-rules/{ruleId}/pause",
    operation_id="pauseAlertRule",
    response_model=Rule,
    summary="Pause an alert rule",
    description="Keeps its crossing state. Needs schedules.manage and If-Match.",
)
async def pause_rule(context: Manager, rule_id: RuleId, expected: Match, asked: Key) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.switch(session, context, rule_id, expected, True)

    return await run_once(context, asked, work)


@router.post(
    "/alert-rules/{ruleId}/resume",
    operation_id="resumeAlertRule",
    response_model=Rule,
    summary="Resume an alert rule",
    description="Checks the rule again from the next day. Needs schedules.manage and If-Match.",
)
async def resume_rule(context: Manager, rule_id: RuleId, expected: Match, asked: Key) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.switch(session, context, rule_id, expected, False)

    return await run_once(context, asked, work)


# The alert rule routes: J12's list, create, change, pause and resume.
