from typing import Annotated

from fastapi import APIRouter, Depends, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.modules.admin.platform.sso import service
from cellscribe.modules.admin.platform.sso.schemas import (
    SsoSettings,
    SsoSettingsUpdate,
    SsoTest,
    SsoTestRequest,
)

router = APIRouter(prefix="/v1/organisations/{organisationId}", tags=["organisations"])
Manage = Annotated[
    OrganisationContext,
    Depends(require_organisation(Capability.SSO_MANAGE, release=FlagName.SINGLE_SIGN_ON)),
]
Fresh = Annotated[
    OrganisationContext,
    Depends(require_organisation(Capability.SSO_MANAGE, release=FlagName.SINGLE_SIGN_ON, fresh_check=True)),
]


@router.get(
    "/sso",
    operation_id="getSsoSettings",
    response_model=SsoSettings,
    summary="Get the organisation's company sign-in (V1)",
    description="The settings, mappings and last test, never the secret. Needs sso.manage.",
)
async def get_sso(context: Manage, response: Response) -> SsoSettings:
    found = await service.read(context)
    response.headers["ETag"] = etag(found.version)
    return found


@router.put(
    "/sso",
    operation_id="saveSsoSettings",
    response_model=SsoSettings,
    summary="Save the organisation's company sign-in (V1)",
    description=(
        "Replaces the settings and mappings with If-Match. Needs sso.manage and a two-step check from the "
        "last 10 minutes. Turning it on or changing the provider needs a passing test of the same values "
        "in the last 10 minutes, else 409. Writes sso.settings_changed on the organisation's chain."
    ),
)
async def save_sso(
    context: Fresh,
    body: SsoSettingsUpdate,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    return await service.save(context, asked, expected, body)


@router.post(
    "/sso/test",
    operation_id="testSsoSettings",
    response_model=SsoTest,
    summary="Test company sign-in with the form's values (V1)",
    description=(
        "Asks the provider over https on public addresses only; a failure is a 200 with a short reason. "
        "Needs sso.manage. Writes sso.tested on the organisation's chain."
    ),
)
async def test_sso(
    context: Fresh, body: SsoTestRequest, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    return await service.run_test(context, asked, body)


# J5's routes: read, save with If-Match and a fresh check, and test the provider.
