from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.delivery.lists import service
from cellscribe.modules.delivery.lists.schemas import (
    Change,
    ChangeCreate,
    ListCreate,
    ListDetail,
    ListPage,
    MemberPage,
)

router = APIRouter(tags=["reports"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.RECIPIENT_LISTS_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.RECIPIENT_LISTS_MANAGE))]
Key = Annotated[RequestKey, Depends(request_key)]
ListId = Annotated[UUID, Path(alias="listId", description="The recipient list's ID.")]
ChangeId = Annotated[UUID, Path(alias="changeId", description="The list change's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/recipient-lists",
    operation_id="listRecipientLists",
    response_model=ListPage,
    summary="List the workspace's recipient lists",
    description="Lists by name with their waiting change; purpose=reports keeps those a report may go to.",
)
async def list_lists(
    context: Reader,
    purpose: Annotated[Literal["reports"] | None, Query(description="Reports keeps usable lists.")] = None,
    limit: Limit = 50,
    cursor: Cursor = None,
) -> ListPage:
    async with context.transaction() as session:
        return await service.read_page(session, context, purpose, (cursor, limit))


@router.post(
    "/recipient-lists",
    operation_id="createRecipientList",
    response_model=ListDetail,
    status_code=201,
    summary="Create a recipient list, waiting for another admin",
    description="Writes the list empty and waiting, its first change pending. Needs recipient_lists.manage.",
)
async def create_list(context: Manager, asked: Key, body: ListCreate) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.create_list(session, context, body)

    return await run_once(context, asked, work)


@router.get(
    "/recipient-lists/{listId}",
    operation_id="getRecipientList",
    response_model=ListDetail,
    summary="Get one recipient list",
    description="The list with its waiting change in full. Needs recipient_lists.read.",
)
async def get_list(context: Reader, list_id: ListId) -> JSONResponse:
    async with context.transaction() as session:
        found = await service.read_list(session, context, list_id)
    return JSONResponse(found.model_dump(mode="json", by_alias=True), headers={"ETag": etag(found.version)})


@router.get(
    "/recipient-lists/{listId}/members",
    operation_id="listRecipientListMembers",
    response_model=MemberPage,
    summary="List a recipient list's members",
    description="The approved members by address, with whether each has turned report emails off.",
)
async def list_members(
    context: Reader, list_id: ListId, limit: Limit = 50, cursor: Cursor = None
) -> MemberPage:
    async with context.transaction() as session:
        return await service.read_members(session, list_id, (cursor, limit))


@router.post(
    "/recipient-lists/{listId}/changes",
    operation_id="proposeRecipientListChange",
    response_model=Change,
    status_code=201,
    summary="Propose a change to a recipient list",
    description="Needs recipient_lists.manage and If-Match; the change waits for another workspace admin.",
)
async def propose(
    context: Manager,
    list_id: ListId,
    body: ChangeCreate,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Key,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.propose_change(session, context, list_id, expected, body)

    return await run_once(context, asked, work)


@router.get(
    "/recipient-list-changes/{changeId}",
    operation_id="getRecipientListChange",
    response_model=Change,
    summary="Get one list change",
    description="The change, its approval and the actions open to the caller. Needs recipient_lists.read.",
)
async def get_change(context: Reader, change_id: ChangeId) -> Change:
    async with context.transaction() as session:
        return await service.read_change(session, context, change_id)


@router.post(
    "/recipient-list-changes/{changeId}/withdraw",
    operation_id="withdrawRecipientListChange",
    response_model=Change,
    summary="Withdraw a waiting list change",
    description="Only the change's author, while it waits. Needs recipient_lists.manage.",
)
async def withdraw(context: Manager, change_id: ChangeId, asked: Key) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.withdraw(session, context, change_id)

    return await run_once(context, asked, work)


# The recipient list routes: J11's lists, members, proposed changes and their withdrawal.
