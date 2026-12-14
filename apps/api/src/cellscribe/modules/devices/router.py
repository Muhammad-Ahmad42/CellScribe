from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.modules.devices import service
from cellscribe.modules.devices.schemas import DeviceCodeCreate, DeviceCodeIssued, DevicePage

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["field"])
Read = Annotated[WorkspaceContext, Depends(require(Capability.DEVICES_READ, release=FlagName.FIELD))]
Manage = Annotated[WorkspaceContext, Depends(require(Capability.DEVICES_MANAGE, release=FlagName.FIELD))]


@router.get(
    "/devices",
    operation_id="listDevices",
    response_model=DevicePage,
    summary="List the phones enrolled to the workspace (V1)",
    description="Never seen first, then oldest contact first. Needs devices.read; flag field.",
)
async def list_devices(
    context: Read,
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> DevicePage:
    return await service.list_devices(context, limit, cursor)


@router.post(
    "/device-codes",
    operation_id="issueDeviceCode",
    response_model=DeviceCodeIssued,
    status_code=201,
    summary="Issue a one-time code for a field engineer's phone (V1)",
    description="Shown once and kept as a hash; a replay answers with code null. Needs devices.manage.",
)
async def issue_device_code(
    context: Manage, body: DeviceCodeCreate, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    return await service.issue_code(context, asked, body)


@router.delete(
    "/devices/{deviceId}",
    operation_id="revokeDevice",
    status_code=204,
    summary="Revoke a phone (V1)",
    description="Its next call answers 401 device-revoked and it wipes itself. Needs devices.manage.",
)
async def revoke_device(context: Manage, device_id: Annotated[UUID, Path(alias="deviceId")]) -> Response:
    await service.revoke_device(context, device_id)
    return Response(status_code=204)


# J16's device routes: the enrolled phones, a one-time code, and revoke.
