from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.delivery.schedules import service
from cellscribe.modules.delivery.schedules.schemas import (
    Schedule,
    ScheduleCreate,
    SchedulePage,
    ScheduleUpdate,
)

router = APIRouter(tags=["reports"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.SCHEDULES_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.SCHEDULES_MANAGE))]
Key = Annotated[RequestKey, Depends(request_key)]
Match = Annotated[IfMatch, Depends(if_match)]
ScheduleId = Annotated[UUID, Path(alias="scheduleId", description="The schedule's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/schedules",
    operation_id="listSchedules",
    response_model=SchedulePage,
    summary="List the workspace's report schedules",
    description="Active schedules by their next send, then paused ones. Needs schedules.read.",
)
async def list_schedules(context: Reader, limit: Limit = 50, cursor: Cursor = None) -> SchedulePage:
    async with context.transaction() as session:
        return await service.read_page(session, context, (cursor, limit))


@router.post(
    "/schedules",
    operation_id="createSchedule",
    response_model=Schedule,
    status_code=201,
    summary="Create a report schedule",
    description="Works out the next send in the workspace's zone. Needs schedules.manage.",
)
async def create_schedule(context: Manager, asked: Key, body: ScheduleCreate) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.create(session, context, body.model_dump())

    return await run_once(context, asked, work)


@router.patch(
    "/schedules/{scheduleId}",
    operation_id="updateSchedule",
    response_model=Schedule,
    summary="Change a report schedule",
    description="Only the fields sent change. Needs schedules.manage and If-Match.",
)
async def update_schedule(
    context: Manager, schedule_id: ScheduleId, body: ScheduleUpdate, expected: Match, asked: Key
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.update(
            session, context, schedule_id, expected, body.model_dump(exclude_unset=True)
        )

    return await run_once(context, asked, work)


@router.post(
    "/schedules/{scheduleId}/pause",
    operation_id="pauseSchedule",
    response_model=Schedule,
    summary="Pause a report schedule",
    description="Stops its sends until it is resumed. Needs schedules.manage and If-Match.",
)
async def pause_schedule(
    context: Manager, schedule_id: ScheduleId, expected: Match, asked: Key
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.switch(session, context, schedule_id, expected, True)

    return await run_once(context, asked, work)


@router.post(
    "/schedules/{scheduleId}/resume",
    operation_id="resumeSchedule",
    response_model=Schedule,
    summary="Resume a report schedule",
    description="Works out the next send again. Needs schedules.manage and If-Match.",
)
async def resume_schedule(
    context: Manager, schedule_id: ScheduleId, expected: Match, asked: Key
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.switch(session, context, schedule_id, expected, False)

    return await run_once(context, asked, work)


# The schedule routes: J12's list, create, change, pause and resume.
