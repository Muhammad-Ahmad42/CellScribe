from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.admin.library import service
from cellscribe.modules.admin.library.schemas import (
    LibraryAction,
    LibraryActionCreate,
    LibraryActionList,
    LibraryActionUpdate,
)

router = APIRouter(prefix="/v1/workspaces/{ws}/library-actions", tags=["settings"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.LIBRARY_ACTIONS_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.LIBRARY_ACTIONS_MANAGE))]
ActionId = Annotated[UUID, Path(alias="actionId", description="The action's ID.")]


@router.get(
    "",
    operation_id="listLibraryActions",
    response_model=LibraryActionList,
    summary="Read the whole action library",
    description=(
        "Every action in one answer, by cause then title, up to 500 with truncated past them; retired "
        "actions only with retired=true. Needs library_actions.read."
    ),
)
async def list_actions(context: Reader, retired: bool = False) -> LibraryActionList:
    return await service.list_actions(context, retired)


@router.post(
    "",
    operation_id="addLibraryAction",
    response_model=LibraryAction,
    status_code=201,
    summary="Add an action to the library",
    description=(
        "The action joins its cause. An unknown cause answers 422 on /cause_code; a title the cause "
        "already has answers 409. Needs library_actions.manage."
    ),
)
async def add_action(
    context: Manager, body: LibraryActionCreate, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    await service.check_cause(context, body.cause_code)

    async def work(session: AsyncSession) -> Answer:
        return await service.add_action(session, context, body)

    return await run_once(context, asked, work)


@router.patch(
    "/{actionId}",
    operation_id="updateLibraryAction",
    response_model=LibraryAction,
    summary="Edit an action, as a new version",
    description=(
        "Writes a new version under the same ID; a retired action answers 404. Without If-Match 428, "
        "with an old one 412. Needs library_actions.manage."
    ),
)
async def update_action(
    context: Manager,
    action_id: ActionId,
    body: LibraryActionUpdate,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    if body.cause_code is not None:
        await service.check_cause(context, body.cause_code)

    async def work(session: AsyncSession) -> Answer:
        return await service.update_action(session, context, action_id, body, expected)

    return await run_once(context, asked, work)


@router.post(
    "/{actionId}/retire",
    operation_id="retireLibraryAction",
    response_model=LibraryAction,
    summary="Retire an action for good",
    description=(
        "Retiring is final and writes a new version. A retired action answers 404. Needs "
        "library_actions.manage."
    ),
)
async def retire_action(
    context: Manager,
    action_id: ActionId,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.retire_action(session, context, action_id, expected)

    return await run_once(context, asked, work)


# J13's four routes: list, add, edit as a new version and retire.
