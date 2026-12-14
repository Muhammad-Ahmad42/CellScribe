from typing import cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.integrations.mail.interface import MailMessage, MailRefusedError, MailSendError
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.outside.message import render_pack
from cellscribe.modules.delivery.outside.queue import KIND
from cellscribe.modules.delivery.reports.files import ChangedReportError
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.jobs import MAX_ATTEMPTS, SendRetryError, stop_before_send
from cellscribe.modules.delivery.sending.mail_source import sender_for
from cellscribe.modules.delivery.sending.settle import settle_report


async def _end(session: AsyncSession, row_id: UUID, report: UUID, state: str, code: str) -> None:
    await outbound.mark_ended(session, row_id, state, code)
    await repository.audit(session, f"outbound.{state}", f"delivery.outbound:{row_id}", {"code": code})
    await settle_report(session, report)


def released(report: dict[str, object]) -> bool:
    scope = report["scope"] if isinstance(report["scope"], dict) else {}
    mark = scope.get("released") or {}
    return report["status"] == "built" and mark.get("hash") == f"sha256:{report['content_hash']}"


async def _prepare(context: JobContext, row_id: UUID) -> tuple[MailMessage, UUID] | None:
    storage = cast(Storage, context.service(STORAGE_SERVICE))
    async with context.transaction() as session:
        row = await outbound.get(session, row_id)
        if await stop_before_send(session, row_id, row) or row is None:
            return None
        report_id = UUID(str(row["report_id"]))
        if await outbound.is_suppressed(session, str(row["address"])):
            await _end(session, row_id, report_id, "suppressed", "suppressed")
            return None
        report = await repository.get_report(session, report_id)
        if report is None or not released(dict(report)):
            await _end(session, row_id, report_id, "failed", "not_approved")
            return None
        try:
            shown = await render_pack(session, storage, cast(UUID, context.workspace_id), report)
        except (ChangedReportError, LookupError, MailRefusedError):
            await _end(session, row_id, report_id, "failed", "not_renderable")
            return None
        if not await outbound.claim(session, row_id):
            return None
        return MailMessage(
            str(row["address"]), shown.subject, shown.text, shown.html, shown.attachments
        ), report_id


async def _after(context: JobContext, row_id: UUID, report: UUID, outcome: str | MailSendError) -> str | None:
    async with context.transaction() as session:
        if isinstance(outcome, str):
            await outbound.mark_sent(session, row_id, outcome)
            await repository.audit(session, "outbound.sent", f"delivery.outbound:{row_id}", {"outside": True})
            await settle_report(session, report)
            return None
        row = await outbound.get(session, row_id)
        if outcome.permanent:
            await outbound.suppress(session, str(row["address"]) if row else "", outcome.code, row_id)
            await _end(session, row_id, report, "bounced", outcome.code)
        elif row is not None and int(row["attempts"]) >= MAX_ATTEMPTS:
            await _end(session, row_id, report, "failed", outcome.code)
        else:
            await outbound.mark_back(session, row_id, outcome.code)
            return outcome.code
    return None


async def outside_send(context: JobContext) -> None:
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


KINDS = (JobKind(KIND, "workspace", outside_send, "Send a pack outside the company", timeout_seconds=120),)


# The outside send job: one approved pack to one address, sent only while its approved hash still holds.
