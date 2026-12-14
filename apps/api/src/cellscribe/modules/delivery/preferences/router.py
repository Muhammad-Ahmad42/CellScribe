from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, workspace_context
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.delivery.preferences import service
from cellscribe.modules.delivery.preferences.schemas import (
    NotificationPreferences,
    NotificationPreferencesUpdate,
)

router = APIRouter(prefix="/v1/workspaces/{ws}/notification-preferences", tags=["notifications"])
Member = Annotated[WorkspaceContext, Depends(workspace_context)]


@router.get(
    "",
    operation_id="getNotificationPreferences",
    response_model=NotificationPreferences,
    summary="Get your notification choices in a workspace",
    description=(
        "The signed-in person's own choices, one row per event they can receive. A kind with no stored "
        "row reads on; service alerts show only for a workspace admin, locked on. Needs membership only."
    ),
)
async def get_preferences(context: Member) -> NotificationPreferences:
    return await service.read_preferences(context)


@router.put(
    "",
    operation_id="replaceNotificationPreferences",
    response_model=NotificationPreferences,
    summary="Save your notification choices in a workspace",
    description=(
        "Replaces the whole set for the signed-in person in this workspace. A kind they cannot receive "
        "answers 422 on its pointer; a locked kind stays on. Needs membership only."
    ),
)
async def replace_preferences(
    context: Member, body: NotificationPreferencesUpdate, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.replace_preferences(session, context, body)

    return await run_once(context, asked, work)


# J2's two routes: read and replace the caller's own choices.
