from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once_as_person
from cellscribe.modules.admin.users import service
from cellscribe.modules.admin.users.schemas import OrganisationUser, OrganisationUserPage

router = APIRouter(prefix="/v1/organisations/{organisationId}/users", tags=["organisations"])
Manage = Depends(require_organisation(Capability.USERS_MANAGE))
Fresh = Depends(require_organisation(Capability.USERS_MANAGE, fresh_check=True))
UserId = Annotated[UUID, Path(alias="userId")]


@router.get(
    "",
    operation_id="listOrganisationUsers",
    response_model=OrganisationUserPage,
    summary="List the people in the organisation",
    description="Members, organisation admins and the deactivated, by name. Needs users.manage.",
)
async def list_users(
    context: Annotated[OrganisationContext, Manage],
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[str | None, Query(min_length=1, description="The page before's next_cursor.")] = None,
) -> OrganisationUserPage:
    return await service.list_users(context, cursor, limit)


@router.post(
    "/{userId}/deactivate",
    operation_id="deactivateUser",
    response_model=OrganisationUser,
    summary="Deactivate a person's account in the organisation",
    description=(
        "Ends their memberships and withdraws their invitations. "
        "Needs users.manage and a fresh two-step check."
    ),
)
async def deactivate_user(
    context: Annotated[OrganisationContext, Fresh],
    asked: Annotated[RequestKey, Depends(request_key)],
    user_id: UserId,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(200, await service.deactivate(session, context, user_id))

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


@router.post(
    "/{userId}/reactivate",
    operation_id="reactivateUser",
    response_model=OrganisationUser,
    summary="Turn a person's account back on in the organisation",
    description=(
        "Clears the mark; ended memberships do not come back. Needs users.manage and a fresh two-step check."
    ),
)
async def reactivate_user(
    context: Annotated[OrganisationContext, Fresh],
    asked: Annotated[RequestKey, Depends(request_key)],
    user_id: UserId,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(200, await service.reactivate(session, context, user_id))

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


# The people routes of J3 under an organisation.
