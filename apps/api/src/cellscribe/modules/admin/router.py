from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn, signed_in
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.admin.invitations import router as invitations_router
from cellscribe.modules.admin.memberships import router as memberships_router
from cellscribe.modules.admin.organisations import router as organisations_router
from cellscribe.modules.admin.profile import update_profile
from cellscribe.modules.admin.roles import router as roles_router
from cellscribe.modules.admin.schemas import Me, MeUpdate, MeUser
from cellscribe.modules.admin.service import me_for
from cellscribe.modules.admin.users import router as users_router

router = APIRouter(tags=["session"])


@router.get(
    "/v1/me",
    operation_id="getMe",
    response_model=Me,
    summary="Get the signed-in person",
    description=(
        "The person, their organisations, their current workspace memberships with capabilities, flags, "
        "role text and start route, and a support person's active grants. The ETag is the profile's version."
    ),
)
async def get_me(request: Request, response: Response, caller: Annotated[SignedIn, Depends(signed_in)]) -> Me:
    found, version = await me_for(runtime_of(request).sessions, caller.user_id)
    response.headers["ETag"] = etag(version)
    return found


@router.patch(
    "/v1/me",
    operation_id="updateMe",
    response_model=MeUser,
    summary="Change the signed-in person's name",
    description="Own account only, no capability. Needs If-Match and an Idempotency-Key.",
)
async def update_me(
    request: Request,
    caller: Annotated[SignedIn, Depends(signed_in)],
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
    body: MeUpdate,
) -> JSONResponse:
    return await update_profile(runtime_of(request).sessions, caller.user_id, asked, expected, body)


for part in (
    organisations_router.router,
    memberships_router.router,
    users_router.router,
    invitations_router.router,
    roles_router.router,
):
    router.include_router(part)


# The admin module's routes: the signed-in person, then the organisation, people, invitation and role routes.
