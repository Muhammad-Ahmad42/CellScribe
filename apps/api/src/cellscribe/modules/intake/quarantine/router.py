from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request
from fastapi.responses import JSONResponse, Response
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import REPLAYED_HEADER, Answer, RequestKey, request_key, run_once
from cellscribe.core.problems import UNAVAILABLE, ProblemError
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.modules.intake.quarantine import changes, service
from cellscribe.modules.intake.quarantine.schemas import (
    AllowlistEntry,
    QuarantinedEmail,
    QuarantinePage,
    QuarantineReleaseAccepted,
)

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["quarantine"])
EmailId = Annotated[UUID, Path(alias="emailId")]
Reader = Annotated[WorkspaceContext, Depends(require(Capability.QUARANTINE_READ))]
Keyed = Annotated[RequestKey, Depends(request_key)]


def storage_of(request: Request) -> Storage:
    runtime = request.app.state.storage
    if not isinstance(runtime, StorageRuntime):
        raise ProblemError(UNAVAILABLE, headers={"Retry-After": "1"})
    return runtime.storage


@router.get(
    "/quarantine",
    operation_id="listQuarantine",
    response_model=QuarantinePage,
    summary="List held emails, newest first",
    description=(
        "The emails held and not yet released or deleted, 50 a page, with how many are held. Every "
        "string from an email is escaped. Needs quarantine.read."
    ),
)
async def list_quarantine(
    context: Reader,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    cursor: Annotated[str | None, Query(min_length=1, max_length=400)] = None,
) -> QuarantinePage:
    return await service.list_quarantine(context, limit, cursor)


@router.get(
    "/quarantine/{emailId}",
    operation_id="getQuarantinedEmail",
    response_model=QuarantinedEmail,
    summary="Get one held email as masked text",
    description=(
        "The held email's checks, files, verdicts and actions. The masked text goes only to a caller who "
        "also holds quarantine.release. Needs quarantine.read."
    ),
)
async def get_quarantined_email(context: Reader, email_id: EmailId) -> QuarantinedEmail:
    return await service.get_email(context, email_id)


@router.post(
    "/quarantine/{emailId}/release",
    operation_id="releaseQuarantinedEmail",
    status_code=202,
    response_model=QuarantineReleaseAccepted,
    summary="Release a held email for processing",
    description=(
        "One caller wins; the second gets 409. An email with an infected file is never released (409). "
        "Needs quarantine.release; a repeat with the same Idempotency-Key answers as the first did."
    ),
)
async def release_quarantined_email(
    context: Annotated[WorkspaceContext, Depends(require(Capability.QUARANTINE_RELEASE))],
    email_id: EmailId,
    asked: Keyed,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await changes.release(session, context, email_id)

    return await run_once(context, asked, work)


@router.delete(
    "/quarantine/{emailId}",
    operation_id="deleteQuarantinedEmail",
    status_code=204,
    summary="Delete a held email and its files",
    description=(
        "The raw message and its files leave storage; the rows and the audit event stay. An email no "
        "longer held answers 409. Needs quarantine.delete."
    ),
)
async def delete_quarantined_email(
    context: Annotated[WorkspaceContext, Depends(require(Capability.QUARANTINE_DELETE))],
    email_id: EmailId,
    asked: Keyed,
    storage: Annotated[Storage, Depends(storage_of)],
) -> Response:
    async def work(session: AsyncSession) -> Answer:
        return await changes.delete(session, context, storage, email_id)

    found = await run_once(context, asked, work)
    replayed = found.headers.get(REPLAYED_HEADER)
    return Response(status_code=204, headers={REPLAYED_HEADER: replayed} if replayed else None)


@router.post(
    "/quarantine/{emailId}/allow-sender",
    operation_id="allowQuarantinedSender",
    status_code=201,
    response_model=AllowlistEntry,
    summary="Add a held email's sender to the allowlist",
    description=(
        "Adds the exact From address the gate authenticated, never a domain. Refused with 409 when the "
        "sender did not pass authentication. 200 when it is already listed. Needs agent_settings.manage "
        "and a fresh check."
    ),
)
async def allow_quarantined_sender(
    context: Annotated[
        WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_MANAGE, fresh_check=True))
    ],
    email_id: EmailId,
    asked: Keyed,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await changes.allow_sender(session, context, email_id)

    return await run_once(context, asked, work)


# Quarantine's routes for F7: list, read, release, delete and allow the sender.
