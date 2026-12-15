from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.integrations.mail.interface import MAX_ATTACHMENT_BYTES, Attachment, MailMessage
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.emails.content import alert_text
from cellscribe.modules.delivery.emails.render import Rendered, render
from cellscribe.modules.delivery.reports.files import pdf_for, xlsx_for
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.alert_text import alert_values
from cellscribe.modules.delivery.sending.approval_message import approval_values


@dataclass(frozen=True)
class Ground:
    storage: Storage
    workspace: UUID
    web: str
    event: str
    ref: str = ""


XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
LINKS = {
    "M1": "/invitations/{ref}",
    "M4": "/reports/{ref}",
    "M5": "/",
    "M8": "/",
    "M9": "/quarantine",
    "M10": "/",
}


async def _files(ground: Ground, report: Mapping[str, Any]) -> tuple[Attachment, ...]:
    found: list[Attachment] = []
    stem = str(report["title"]).replace("/", "-")
    if "pdf" in report["formats"]:
        data = await pdf_for(ground.storage, ground.workspace, report, report["pdf_theme"])
        found.append(Attachment(f"{stem}.pdf", "application/pdf", data))
    if "xlsx" in report["formats"]:
        data = await xlsx_for(ground.storage, ground.workspace, report)
        found.append(Attachment(f"{stem}.xlsx", XLSX_TYPE, data))
    return tuple(each for each in found if len(each.data) <= MAX_ATTACHMENT_BYTES)


async def _report_values(
    session: AsyncSession, ground: Ground, row: Mapping[str, Any]
) -> tuple[dict[str, object], tuple[Attachment, ...]]:
    report = await repository.get_report(session, UUID(str(row["report_id"])))
    if report is None:
        raise LookupError("report")
    attachments = await _files(ground, report)
    return {"title": report["title"], "attached": bool(attachments), "ref": str(report["id"])}, attachments


def _mail(row: Mapping[str, Any], made: Rendered, attachments: tuple[Attachment, ...]) -> MailMessage:
    return MailMessage(str(row["address"]), made.subject, made.text, made.html, attachments)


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
    elif template == "M8":
        values = await approval_values(session, ground.workspace, ground.web, row, ground.event == "reminder")
        return _mail(row, render(template, {**values, "link": ground.web}), attachments)
    elif template == "M1":
        values["ref"] = await outbound.invitation_token(session, UUID(str(row["invitation_id"])))
    link = ground.web + LINKS[template].format(ref=values.get("ref", ""))
    return _mail(row, render(template, {**values, "link": link}), attachments)


# The message of one outbound row: its template filled from the report or the event, with the PDF if it fits.
