from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.responses import JSONResponse, Response
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import check_capability
from cellscribe.core.access.workspace import WorkspaceContext, require, workspace_context
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.core.problems import NOT_FOUND, UNAVAILABLE, ProblemError
from cellscribe.integrations.scanner.verdicts import Scanner
from cellscribe.integrations.storage.route import storage_of
from cellscribe.modules.delivery.branding import logo_service, service
from cellscribe.modules.delivery.branding.schemas import Branding, BrandingUpdate

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["settings"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.BRANDING_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.BRANDING_MANAGE))]
LOGO_HEADERS = {"Content-Security-Policy": "default-src 'none'", "X-Content-Type-Options": "nosniff"}
LOGO_BODY = {
    "required": True,
    "content": {
        "multipart/form-data": {
            "schema": {
                "type": "object",
                "required": ["logo"],
                "additionalProperties": False,
                "properties": {"logo": {"type": "string", "format": "binary"}},
            }
        }
    },
}


def scanner_of(request: Request) -> Scanner:
    found = getattr(request.app.state, "scanner", None)
    if not isinstance(found, Scanner):
        raise ProblemError(UNAVAILABLE, headers={"Retry-After": "30"})
    return found


async def logo_reader(
    context: Annotated[WorkspaceContext, Depends(workspace_context)],
) -> WorkspaceContext:
    if context.support:
        raise ProblemError(NOT_FOUND)
    if Capability.REPORTS_READ not in context.capabilities:
        check_capability(Capability.BRANDING_READ, context.capabilities)
    return context


def with_etag(shown: Branding) -> JSONResponse:
    return JSONResponse(shown.model_dump(mode="json"), headers={"ETag": etag(shown.version)})


@router.get(
    "/branding",
    operation_id="getBranding",
    response_model=Branding,
    summary="Get the name and logo on reports",
    description="With no branding row the name is the operator's and the version is 1. Needs branding.read.",
)
async def get_branding(context: Reader) -> JSONResponse:
    return with_etag(await service.get_branding(context))


@router.patch(
    "/branding",
    operation_id="updateBranding",
    response_model=Branding,
    summary="Change the name on reports",
    description="Needs branding.manage and If-Match; the first write after version 1 makes version 2.",
)
async def update_branding(
    context: Manager,
    body: BrandingUpdate,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        shown = await service.rename(session, context, body, expected)
        return Answer(200, shown, {"ETag": etag(shown.version)})

    return await run_once(context, asked, work)


@router.get(
    "/branding/logo",
    operation_id="getBrandingLogo",
    response_class=Response,
    responses={200: {"content": {"image/png": {"schema": {"type": "string", "format": "binary"}}}}},
    summary="Get the logo image",
    description=(
        "The re-encoded PNG. With version, the logo that branding version showed, cached as immutable; "
        "without it, the current logo. Needs branding.read or reports.read."
    ),
)
async def get_branding_logo(
    request: Request,
    context: Annotated[WorkspaceContext, Depends(logo_reader)],
    version: Annotated[
        int | None, Query(ge=1, description="The branding version whose logo to send.")
    ] = None,
) -> Response:
    data = await service.logo_bytes(context, storage_of(request).storage, version)
    cache = "private, max-age=31536000, immutable" if version is not None else "private, no-cache"
    return Response(data, media_type="image/png", headers={**LOGO_HEADERS, "Cache-Control": cache})


@router.post(
    "/branding/logo",
    operation_id="uploadBrandingLogo",
    response_model=Branding,
    openapi_extra={"requestBody": LOGO_BODY},
    summary="Upload or replace the logo",
    description=(
        "One PNG or JPEG of at most 2,000,000 bytes and 2,000 by 2,000 pixels, at least 80 pixels high, "
        "judged by its content. Scanned, decoded in a child process and re-encoded. Needs branding.manage."
    ),
)
async def upload_branding_logo(
    request: Request,
    context: Manager,
    expected: Annotated[IfMatch, Depends(if_match)],
    key: Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=255)],
) -> JSONResponse:
    stores = (storage_of(request).storage, scanner_of(request))
    return await logo_service.upload_logo(context, request, key, expected, stores)


@router.delete(
    "/branding/logo",
    operation_id="removeBrandingLogo",
    response_model=Branding,
    summary="Remove the logo",
    description="New reports show the name alone; built ones keep their logo. Needs branding.manage.",
)
async def remove_branding_logo(
    context: Manager, expected: Annotated[IfMatch, Depends(if_match)]
) -> JSONResponse:
    return with_etag(await service.remove_logo(context, expected))


# Branding routes for J20: read and rename, and the logo's get, upload and removal.
