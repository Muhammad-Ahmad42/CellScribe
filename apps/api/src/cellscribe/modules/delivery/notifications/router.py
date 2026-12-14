from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response

from cellscribe.core.access.workspace import WorkspaceContext, workspace_context
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.delivery.notifications import service
from cellscribe.modules.delivery.notifications.schemas import Count, ItemPage, ReadAll

router = APIRouter(tags=["notifications"])
Member = Annotated[WorkspaceContext, Depends(workspace_context)]
Key = Annotated[RequestKey, Depends(request_key)]
Limit = Annotated[int, Query(ge=1, le=50, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]
NotificationId = Annotated[UUID, Path(alias="notificationId", description="The notification's ID.")]


@router.get(
    "/notifications",
    operation_id="listNotifications",
    response_model=ItemPage,
    summary="List your notifications",
    description="The signed-in person's own items, newest first, each resolved when read. Needs membership.",
)
async def list_notifications(context: Member, limit: Limit = 20, cursor: Cursor = None) -> ItemPage:
    async with context.transaction() as session:
        return await service.read_page(session, context, cursor, limit)


@router.get(
    "/notifications/unread-count",
    operation_id="getUnreadNotificationsCount",
    response_model=Count,
    summary="Count your unread notifications",
    description="The signed-in person's own unread items in this workspace. Needs membership.",
)
async def unread_count(context: Member) -> Count:
    async with context.transaction() as session:
        return await service.unread_count(session)


@router.post(
    "/notifications/read-all",
    operation_id="markAllNotificationsRead",
    response_model=Count,
    summary="Mark your notifications read",
    description="Marks the caller's own items up to the given time and counts them. Needs membership.",
)
async def read_all(context: Member, _asked: Key, body: ReadAll) -> Count:
    async with context.transaction() as session:
        return await service.mark_all_read(session, body.up_to)


@router.post(
    "/notifications/{notificationId}/read",
    operation_id="markNotificationRead",
    response_model=None,
    status_code=204,
    summary="Mark one notification read",
    description="Only the caller's own item; marking a read item again changes nothing. Needs membership.",
)
async def read_one(context: Member, _asked: Key, notification_id: NotificationId) -> Response:
    async with context.transaction() as session:
        await service.mark_read(session, notification_id)
    return Response(status_code=204)


# The notification routes: O3's own list, C1's unread count and marking one or all read.
