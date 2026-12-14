from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.device import (
    VERSION_HEADER,
    DeviceCaller,
    DeviceMember,
    device_caller,
    device_member,
)
from cellscribe.core.access.field_app import check_app_version, field_app_or_404
from cellscribe.core.access.origin import origin_address
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import identity, user_id_for
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once_as_person
from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.modules.devices import enrolment, phone
from cellscribe.modules.devices.schemas import DeviceEnrolled, DeviceEnrolment, DeviceSession, FieldConfig

router = APIRouter(prefix="/v1", tags=["field"])


@router.get(
    "/public/field-config",
    operation_id="getFieldConfig",
    response_model=FieldConfig,
    summary="Read the server's public settings for the field app (V1)",
    description="No session and no tenant data: the issuer, the public client and the version floor.",
)
async def get_field_config(request: Request, response: Response) -> FieldConfig:
    response.headers["Cache-Control"] = "public, max-age=300"
    return phone.field_config(field_app_or_404(), runtime_of(request).identity)


@router.post(
    "/devices",
    operation_id="enrolDevice",
    response_model=DeviceEnrolled,
    status_code=201,
    summary="Enrol a phone with a one-time code (field app, V1)",
    description="A field sign-in from the last 10 minutes and the code; only the token's hash is kept.",
)
async def enrol_device(
    request: Request,
    claims: Annotated[IdentityClaims, Depends(identity)],
    app_version: Annotated[str, VERSION_HEADER],
    asked: Annotated[RequestKey, Depends(request_key)],
    body: DeviceEnrolment,
) -> JSONResponse:
    app = field_app_or_404()
    check_app_version(app, app_version)
    runtime = runtime_of(request)
    enrolment.check_sign_in(claims, app, runtime.clock())
    user_id = await user_id_for(runtime.sessions, claims, runtime.identity)
    await enrolment.count_try(runtime.sessions, user_id, origin_address(request))

    async def work(session: AsyncSession) -> Answer:
        return await enrolment.enrol(session, user_id, body)

    return await run_once_as_person(runtime.sessions, user_id, asked, work)


@router.get(
    "/devices/me",
    operation_id="getDeviceSession",
    response_model=DeviceSession,
    summary="Read the enrolled phone's session (field app, V1)",
    description="With the device token: revoked, expired, version, membership and capability, each call.",
)
async def get_device_session(member: Annotated[DeviceMember, Depends(device_member)]) -> DeviceSession:
    return await phone.device_session(member)


@router.post(
    "/devices/me/sign-out",
    operation_id="signOutDevice",
    status_code=204,
    summary="Sign the phone out (field app, V1)",
    description="Revokes the device token; a repeat answers 401 device-revoked.",
)
async def sign_out_device(caller: Annotated[DeviceCaller, Depends(device_caller)]) -> Response:
    await phone.sign_out(caller)
    return Response(status_code=204)


# The field app's own routes: the public config, enrolment, the device session and sign-out.
