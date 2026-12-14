from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.admin.support import service
from cellscribe.modules.admin.support.schemas import (
    SupportGrant,
    SupportGrantCreate,
    SupportGrantExtend,
    SupportGrantPage,
    SupportStaff,
)

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["settings"])
Manage = Annotated[WorkspaceContext, Depends(require(Capability.SUPPORT_GRANTS_MANAGE, fresh_check=True))]
ManageNow = Annotated[WorkspaceContext, Depends(require(Capability.SUPPORT_GRANTS_MANAGE))]


@router.get(
    "/support-staff",
    operation_id="listSupportStaff",
    response_model=SupportStaff,
    summary="List the support people who may be granted access",
    description="Names and teams only, from the support directory. Needs support_grants.manage.",
)
async def list_support_staff(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SUPPORT_GRANTS_MANAGE))],
) -> SupportStaff:
    return await service.list_staff(context)


@router.get(
    "/support-grants",
    operation_id="listSupportGrants",
    response_model=SupportGrantPage,
    summary="List support grants, active or past",
    description="Active grants with their actions, or past grants, newest first. Needs service_health.read.",
)
async def list_support_grants(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SERVICE_HEALTH_READ))],
    state: Annotated[Literal["active", "past"], Query(description="Active grants, or past ones.")],
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> SupportGrantPage:
    return await service.list_grants(context, state, limit, cursor)


@router.post(
    "/support-grants",
    operation_id="grantSupportAccess",
    response_model=SupportGrant,
    status_code=201,
    summary="Grant support read-only access",
    description=(
        "Gives one support person read-only access for 24, 72 or 168 hours. Needs support_grants.manage "
        "and a two-step check from the last 5 minutes. A second active grant for the person answers 409."
    ),
)
async def grant_support_access(
    context: Manage, body: SupportGrantCreate, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.create_grant(session, body)

    return await run_once(context, asked, work)


@router.post(
    "/support-grants/{grantId}/extend",
    operation_id="extendSupportGrant",
    response_model=SupportGrant,
    summary="Extend support access",
    description=(
        "Adds 24, 72 or 168 hours to the grant's end, never past 7 days from now. Needs "
        "support_grants.manage, If-Match and a two-step check from the last 5 minutes."
    ),
)
async def extend_support_grant(
    context: Manage,
    grant_id: Annotated[UUID, Path(alias="grantId")],
    body: SupportGrantExtend,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.extend_grant(session, grant_id, body, expected)

    return await run_once(context, asked, work)


@router.post(
    "/support-grants/{grantId}/end",
    operation_id="endSupportGrant",
    response_model=SupportGrant,
    summary="End support access",
    description="Ends the grant now. Needs support_grants.manage and If-Match, with no fresh check.",
)
async def end_support_grant(
    context: ManageNow,
    grant_id: Annotated[UUID, Path(alias="grantId")],
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.end_grant(session, grant_id, expected)

    return await run_once(context, asked, work)


# The support routes for J21: staff, grants list, grant, extend and end.
