from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once_as_person
from cellscribe.core.ids import uuid7
from cellscribe.core.names import local_part_error, name_error, refuse_any
from cellscribe.core.problems import MAILBOX_TAKEN, RATE_LIMITED, VALIDATION, FieldError, ProblemError
from cellscribe.core.rate_limits import Rule, take
from cellscribe.modules.admin.organisations import repository
from cellscribe.modules.admin.organisations.schemas import (
    MailboxAddress,
    WorkspaceCreate,
    WorkspaceCreated,
    WorkspaceId,
)
from cellscribe.modules.admin.organisations.settings import HostedSettings, hosted_settings
from cellscribe.modules.analysis.service import ensure_catalogue
from cellscribe.modules.intake.mailboxes.service import create_hosted_mailbox
from cellscribe.modules.intake.sources.service import ensure_sources

TRIES = Rule("workspace_create", 10, 3600)
KNOWN_ZONE = text("SELECT EXISTS (SELECT 1 FROM pg_timezone_names z WHERE z.name = :zone)")
TAKEN = "That address is taken. Try another."


async def count_try(context: OrganisationContext) -> None:
    async with context.transaction() as session:
        verdict = await take(session, TRIES, str(context.user_id))
    if not verdict.allowed:
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(verdict.retry_after)})


def refuse_names(body: WorkspaceCreate) -> None:
    refuse_any(
        [
            name_error("/name", body.name),
            name_error("/operator_name", body.operator_name),
            name_error("/region", body.region),
            local_part_error("/mailbox_local_part", body.mailbox_local_part),
        ]
    )


async def build(
    session: AsyncSession,
    context: OrganisationContext,
    body: WorkspaceCreate,
    ground: HostedSettings,
    new_id: UUID,
) -> Answer:
    if not await session.scalar(KNOWN_ZONE, {"zone": body.time_zone}):
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/time_zone", detail="is not a known time zone")]
        )
    await repository.create_workspace(
        session,
        {
            "id": new_id,
            "org": context.organisation_id,
            "name": body.name,
            "operator": body.operator_name,
            "region": body.region,
            "zone": body.time_zone,
            "data_region": ground.data_region,
        },
    )
    address = f"{body.mailbox_local_part}@{ground.mailbox_domain}"
    if not await create_hosted_mailbox(session, address):
        raise ProblemError(MAILBOX_TAKEN, errors=[FieldError(pointer="/mailbox_local_part", detail=TAKEN)])
    await ensure_sources(session)
    await ensure_catalogue(session)
    return Answer(
        201, WorkspaceCreated(workspace=WorkspaceId(id=new_id), mailbox=MailboxAddress(address=address))
    )


async def create_workspace(
    context: OrganisationContext, asked: RequestKey, body: WorkspaceCreate
) -> JSONResponse:
    ground = hosted_settings()
    await count_try(context)
    refuse_names(body)
    new_id = uuid7()

    async def work(session: AsyncSession) -> Answer:
        return await build(session, context, body, ground, new_id)

    return await run_once_as_person(context.sessions, context.user_id, asked, work, workspace_id=new_id)


# createWorkspace: the try counted first, then one transaction for the key, definer, mailbox and rows.
