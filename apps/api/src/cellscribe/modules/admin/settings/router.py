from typing import Annotated

from fastapi import APIRouter, Depends, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.admin.settings import service
from cellscribe.modules.admin.settings.schemas import WorkspaceSettings, WorkspaceSettingsUpdate

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["settings"])


@router.get(
    "/settings",
    operation_id="getWorkspaceSettings",
    response_model=WorkspaceSettings,
    summary="Get the workspace's settings",
    description=(
        "The details, the latest time zone and the data-health limits, with what the caller may change "
        "and why not. The ETag carries the version. Needs settings.read."
    ),
)
async def get_settings(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SETTINGS_READ))], response: Response
) -> WorkspaceSettings:
    found, _ = await service.read_settings(context)
    response.headers["ETag"] = etag(found.version)
    return found


@router.patch(
    "/settings",
    operation_id="updateWorkspaceSettings",
    response_model=WorkspaceSettings,
    summary="Change the workspace's settings",
    description=(
        "Only the changed fields, in one write. Each field is checked against its capability; a refused "
        "field answers 403 with its pointer. A new zone takes effect at the next local midnight. "
        "Without If-Match 428, with an old one 412. Needs settings.read; the fields need settings.manage "
        "and, for the zone, an organisation admin."
    ),
)
async def update_settings(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SETTINGS_READ))],
    body: WorkspaceSettingsUpdate,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    admin = await service.is_org_admin(context)

    async def work(session: AsyncSession) -> Answer:
        return await service.apply_update(session, context, body, expected, admin)

    return await run_once(context, asked, work)


# J6's two routes: the settings and their change.
