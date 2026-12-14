from collections.abc import Mapping
from typing import Any, cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.context import JobContext
from cellscribe.integrations.mail.interface import MailMessage, MailRefusedError, MailSendError
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports.files import ChangedReportError
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.mail_source import sender_for, web_address_for
from cellscribe.modules.delivery.sending.prepare import Ground, message_for
from cellscribe.modules.delivery.sending.settle import settle_report

MAX_ATTEMPTS = 3


class SendRetryError(Exception):
    pass


async def _end(session: AsyncSession, row_id: UUID, report: object, state: str, code: str) -> None:
    await outbound.mark_ended(session, row_id, state, code)
    await repository.audit(session, f"outbound.{state}", f"delivery.outbound:{row_id}", {"code": code})
    if report is not None:
        await settle_report(session, UUID(str(report)))


async def stop_before_send(session: AsyncSession, row_id: UUID, row: Mapping[str, Any] | None) -> bool:
    if row is None:
        return True
    if row["state"] == "sending":
        await _end(session, row_id, row["report_id"], "failed", "interrupted")
        return True
    return bool(row["state"] != "queued")


async def _prepare(context: JobContext, row_id: UUID) -> tuple[MailMessage, object] | None:
    storage = cast(Storage, context.service(STORAGE_SERVICE))
    async with context.transaction() as session:
        row = await outbound.get(session, row_id)
        if await stop_before_send(session, row_id, row):
            return None
        if row is None:
            return None
        if await outbound.is_suppressed(session, str(row["address"])):
            await _end(session, row_id, row["report_id"], "suppressed", "suppressed")
            return None
        event = str(context.payload.get("event") or "")
        ground = Ground(
            storage,
            cast(UUID, context.workspace_id),
            web_address_for(context),
            event,
            str(context.payload.get("ref") or ""),
        )
        try:
            message = await message_for(session, ground, row)
        except (ChangedReportError, LookupError, MailRefusedError):
            await _end(session, row_id, row["report_id"], "failed", "not_renderable")
            return None
        if not await outbound.claim(session, row_id):
            return None
        return message, row["report_id"]


async def _after(
    context: JobContext, row_id: UUID, report: object, outcome: str | MailSendError
) -> str | None:
    async with context.transaction() as session:
        if isinstance(outcome, str):
            await outbound.mark_sent(session, row_id, outcome)
            await repository.audit(session, "outbound.sent", f"delivery.outbound:{row_id}", {})
            if report is not None:
                await settle_report(session, UUID(str(report)))
            return None
        row = await outbound.get(session, row_id)
        if outcome.permanent:
            address = str(row["address"]) if row else ""
            await outbound.suppress(session, address, outcome.code, row_id)
            await _end(session, row_id, report, "bounced", outcome.code)
        elif row is not None and int(row["attempts"]) >= MAX_ATTEMPTS:
            await _end(session, row_id, report, "failed", outcome.code)
        else:
            await outbound.mark_back(session, row_id, outcome.code)
            return outcome.code
    return None


async def send(context: JobContext) -> None:
    row_id = UUID(str(context.payload["outbound_id"]))
    prepared = await _prepare(context, row_id)
    if prepared is None:
        return
    message, report = prepared
    outcome: str | MailSendError
    try:
        outcome = await sender_for(context).send(message)
    except MailSendError as error:
        outcome = error
    retry = await _after(context, row_id, report, outcome)
    if retry is not None:
        raise SendRetryError(retry)


# The send job: one outbound row, rendered and sent, then sent, retried, bounced or failed after three tries.
