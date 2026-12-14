from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.integrations.mail.interface import MAX_ATTACHMENT_BYTES, Attachment, MailMessage
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.emails.content import alert_text
from cellscribe.modules.delivery.emails.render import render
from cellscribe.modules.delivery.reports.files import pdf_for
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.alert_text import alert_values


@dataclass(frozen=True)
class Ground:
    storage: Storage
    workspace: UUID
    web: str
    event: str
    ref: str = ""


LINKS = {"M1": "/invitations/{ref}", "M4": "/reports/{ref}", "M5": "/", "M9": "/quarantine", "M10": "/"}


async def _report_values(
    session: AsyncSession, ground: Ground, row: Mapping[str, Any]
) -> tuple[dict[str, object], tuple[Attachment, ...]]:
    report = await repository.get_report(session, UUID(str(row["report_id"])))
    if report is None:
        raise LookupError("report")
    attachments: tuple[Attachment, ...] = ()
    if "pdf" in report["formats"]:
        data = await pdf_for(ground.storage, ground.workspace, report, report["pdf_theme"])
        if len(data) <= MAX_ATTACHMENT_BYTES:
            name = f"{report['title']}.pdf".replace("/", "-")
            attachments = (Attachment(name, "application/pdf", data),)
    return {"title": report["title"], "attached": bool(attachments), "ref": str(report["id"])}, attachments


async def message_for(session: AsyncSession, ground: Ground, row: Mapping[str, Any]) -> MailMessage:
    template = str(row["template"])
    values: dict[str, object] = {}
    attachments: tuple[Attachment, ...] = ()
    if template == "M4":
        values, attachments = await _report_values(session, ground, row)
    elif template == "M10":
        values["headline"], values["detail"] = alert_text(ground.event)
    elif template == "M5":
        values = await alert_values(session, ground.ref)
    elif template == "M1":
        values["ref"] = await outbound.invitation_token(session, UUID(str(row["invitation_id"])))
    link = ground.web + LINKS[template].format(ref=values.get("ref", ""))
    made = render(template, {**values, "link": link})
    return MailMessage(str(row["address"]), made.subject, made.text, made.html, attachments)


# The message of one outbound row: its template filled from the report or the event, with the PDF if it fits.
