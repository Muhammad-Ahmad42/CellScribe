from typing import Annotated

from fastapi import APIRouter, Depends, Request

from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn, signed_in
from cellscribe.modules.admin.schemas import Me
from cellscribe.modules.admin.service import me_for

router = APIRouter(prefix="/v1", tags=["session"])


@router.get(
    "/me",
    operation_id="getMe",
    response_model=Me,
    summary="Get the signed-in person",
    description=(
        "The person, their organisations and their current workspace memberships with capabilities, "
        "flags, role text and start route. Read with only the caller's user set."
    ),
)
async def get_me(request: Request, caller: Annotated[SignedIn, Depends(signed_in)]) -> Me:
    return await me_for(runtime_of(request).sessions, caller.user_id)


# The admin module's session route: GET /v1/me for the verified caller.
