from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse, Response
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.intake.rules import allowlist_service as service
from cellscribe.modules.intake.rules.allowlist_schemas import SenderEntry, SenderEntryCreate, SenderEntryPage

router = APIRouter(tags=["settings"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_MANAGE, fresh_check=True))]


@router.get(
    "/sender-allowlist",
    operation_id="listAllowedSenders",
    response_model=SenderEntryPage,
    summary="List the sender allowlist",
    description="The allowed addresses and domains, newest first, 50 a page. Needs agent_settings.read.",
)
async def list_allowed_senders(
    context: Reader,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    cursor: Annotated[str | None, Query(min_length=1, max_length=400)] = None,
) -> SenderEntryPage:
    return await service.list_senders(context, limit, cursor)


@router.post(
    "/sender-allowlist",
    operation_id="addAllowedSender",
    response_model=SenderEntry,
    status_code=201,
    summary="Add a sender to the allowlist",
    description=(
        "One address or domain, lower-cased and written at once. A sender already listed answers 409. "
        "Needs agent_settings.manage and a fresh check; a repeat with the same Idempotency-Key answers "
        "as the first did."
    ),
)
async def add_allowed_sender(
    context: Manager, body: SenderEntryCreate, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(201, await service.add_sender(session, context, body))

    return await run_once(context, asked, work)


@router.delete(
    "/sender-allowlist/{entryId}",
    operation_id="removeAllowedSender",
    status_code=204,
    summary="Remove a sender from the allowlist",
    description=(
        "Later mail from it is held in quarantine. An entry already removed answers 404. "
        "Needs agent_settings.manage and a fresh check."
    ),
)
async def remove_allowed_sender(
    context: Manager, entry_id: Annotated[UUID, Path(alias="entryId")]
) -> Response:
    await service.remove_sender(context, entry_id)
    return Response(status_code=204)


# The allowlist's three routes for J10.
