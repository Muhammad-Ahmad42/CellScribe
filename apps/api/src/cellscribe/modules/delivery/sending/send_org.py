from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.integrations.mail.interface import MailMessage, MailRefusedError, MailSendError
from cellscribe.modules.delivery.emails.render import render
from cellscribe.modules.delivery.sending.mail_source import sender_for, web_address_for

TICKET = text("SELECT address, organisation_id, token, suppressed FROM core.invitation_send_ticket(:id)")
ATTEMPTS = text("SELECT attempts, max_attempts FROM delivery.send_org_attempts(:job)")
RECORD = text("SELECT delivery.record_org_outbound(:org, 'M1', :address, '', :id, :occurrence)")
MARK = text("SELECT delivery.mark_org_outbound(:id, :sent, :message, :error, :final)")
GONE = "CS404"


class SendOrgRetryError(Exception):
    pass


def _gone(error: DBAPIError) -> bool:
    return getattr(error.orig, "sqlstate", None) == GONE


async def _mark(
    context: JobContext, outbound: UUID, sent: bool, message: str | None, error: MailSendError | None
) -> None:
    values = {
        "id": outbound,
        "sent": sent,
        "message": message,
        "error": error.code if error else None,
        "final": error.permanent if error else True,
    }
    async with context.transaction() as session:
        await session.execute(MARK, values)


async def _last_try(context: JobContext) -> bool:
    async with context.transaction() as session:
        found = (await session.execute(ATTEMPTS, {"job": context.id})).first()
    return found is None or int(found[0]) >= int(found[1])


async def _prepare(context: JobContext, invitation: UUID) -> tuple[UUID, MailMessage | None] | None:
    try:
        async with context.transaction() as session:
            ticket = (await session.execute(TICKET, {"id": invitation})).one()
            occurrence = f"send_org:{context.id}"
            values = {"org": ticket.organisation_id, "address": ticket.address, "id": invitation}
            outbound = await session.scalar(RECORD, {**values, "occurrence": occurrence})
    except DBAPIError as error:
        if _gone(error):
            return None
        raise
    if ticket.suppressed:
        return UUID(str(outbound)), None
    link = f"{web_address_for(context)}/invitations/{ticket.token}"
    made = render("M1", {"ref": ticket.token, "link": link})
    return UUID(str(outbound)), MailMessage(str(ticket.address), made.subject, made.text, made.html)


async def send_org(context: JobContext) -> None:
    invitation = UUID(str(context.payload["invitation_id"]))
    prepared = await _prepare(context, invitation)
    if prepared is None:
        return
    outbound, message = prepared
    if message is None:
        await _mark(context, outbound, False, None, MailSendError("suppressed", permanent=True))
        return
    try:
        sent = await sender_for(context).send(message)
    except MailRefusedError:
        await _mark(context, outbound, False, None, MailSendError("not_renderable", permanent=True))
        return
    except MailSendError as error:
        final = error.permanent or await _last_try(context)
        await _mark(context, outbound, False, None, MailSendError(error.code, permanent=final))
        if not final:
            raise SendOrgRetryError(error.code) from error
        return
    await _mark(context, outbound, True, sent, None)


KINDS: tuple[JobKind, ...] = (
    JobKind("send_org", "platform", send_org, "Send an invitation", timeout_seconds=120),
)


# The platform send of an invitation: a link made for this send, mailed and recorded on the organisation.
