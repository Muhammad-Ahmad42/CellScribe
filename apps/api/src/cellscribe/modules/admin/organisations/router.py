from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import (
    OrganisationContext,
    require_any_organisation,
    require_organisation,
)
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once_as_person
from cellscribe.modules.admin.organisations import create, service, workspaces
from cellscribe.modules.admin.organisations.schemas import (
    Organisation,
    OrganisationUpdate,
    OrganisationWorkspace,
    OrganisationWorkspacePage,
    WorkspaceAdminRequest,
    WorkspaceCreate,
    WorkspaceCreated,
)

router = APIRouter(prefix="/v1/organisations/{organisationId}", tags=["organisations"])
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "",
    operation_id="getOrganisation",
    response_model=Organisation,
    summary="Get an organisation's details",
    description="Needs organisations.manage, workspaces.manage or workspaces.read. The ETag is the version.",
)
async def get_organisation(
    response: Response,
    context: Annotated[
        OrganisationContext,
        Depends(
            require_any_organisation(
                Capability.ORGANISATIONS_MANAGE, Capability.WORKSPACES_MANAGE, Capability.WORKSPACES_READ
            )
        ),
    ],
) -> Organisation:
    found = await service.get_organisation(context)
    response.headers["ETag"] = etag(found.version)
    return found


@router.patch(
    "",
    operation_id="updateOrganisation",
    response_model=Organisation,
    summary="Save an organisation's name, type and country",
    description="Needs organisations.manage and If-Match. Writes organisation.updated.",
)
async def update_organisation(
    response: Response,
    context: Annotated[OrganisationContext, Depends(require_organisation(Capability.ORGANISATIONS_MANAGE))],
    expected: Annotated[IfMatch, Depends(if_match)],
    update: OrganisationUpdate,
) -> Organisation:
    found = await service.update_organisation(context, expected, update)
    response.headers["ETag"] = etag(found.version)
    return found


@router.get(
    "/workspaces",
    operation_id="listOrganisationWorkspaces",
    response_model=OrganisationWorkspacePage,
    summary="List the organisation's workspaces",
    description="Every workspace, member or not, by name, with counts. Needs workspaces.read.",
)
async def list_workspaces(
    context: Annotated[OrganisationContext, Depends(require_organisation(Capability.WORKSPACES_READ))],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> OrganisationWorkspacePage:
    return await workspaces.list_workspaces(context, cursor, limit)


@router.post(
    "/workspaces",
    operation_id="createWorkspace",
    status_code=201,
    response_model=WorkspaceCreated,
    summary="Create a workspace with its hosted mailbox",
    description="Needs workspaces.manage. Makes the workspace, its mailbox and the caller's admin role.",
)
async def create_workspace(
    context: Annotated[OrganisationContext, Depends(require_organisation(Capability.WORKSPACES_MANAGE))],
    asked: Annotated[RequestKey, Depends(request_key)],
    body: WorkspaceCreate,
) -> JSONResponse:
    return await create.create_workspace(context, asked, body)


@router.post(
    "/workspaces/{workspaceId}/admins",
    operation_id="assignWorkspaceAdmin",
    response_model=OrganisationWorkspace,
    summary="Make someone the workspace's admin",
    description="Needs members.manage and a two-step check from the last 10 minutes.",
)
async def assign_workspace_admin(
    context: Annotated[
        OrganisationContext,
        Depends(require_organisation(Capability.MEMBERS_MANAGE, fresh_check=True)),
    ],
    asked: Annotated[RequestKey, Depends(request_key)],
    workspace_id: Annotated[UUID, Path(alias="workspaceId")],
    body: WorkspaceAdminRequest,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(200, await workspaces.assign_admin(session, context, workspace_id, body.user_id))

    return await run_once_as_person(context.sessions, context.user_id, asked, work)


# The organisation routes: details, its workspaces, creating one and assigning its admin.
