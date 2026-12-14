import html
import re
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.integrations.mail.interface import MAX_ATTACHMENT_BYTES, Attachment
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery.outside import recipients
from cellscribe.modules.delivery.reports import reads
from cellscribe.modules.delivery.reports.files import pdf_for, xlsx_for

XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
UNSAFE = re.compile(r"[^\w .-]")


@dataclass(frozen=True)
class Rendered:
    subject: str
    text: str
    html: str
    attachments: tuple[Attachment, ...]
    matched: int
    total: int
    content_hash: str
    to: tuple[Mapping[str, Any], ...]
    addresses: tuple[str, ...]


def file_name(title: str, extension: str) -> str:
    return f"{UNSAFE.sub('', title).strip() or 'compliance-pack'}.{extension}"


async def _files(storage: Storage, workspace: UUID, row: Mapping[str, Any]) -> tuple[Attachment, ...]:
    title, found = str(row["title"]), []
    if "pdf" in row["formats"]:
        data = await pdf_for(storage, workspace, row, str(row["pdf_theme"]))
        found.append(Attachment(file_name(title, "pdf"), "application/pdf", data))
    if "xlsx" in row["formats"]:
        found.append(Attachment(file_name(title, "xlsx"), XLSX, await xlsx_for(storage, workspace, row)))
    return tuple(each for each in found if len(each.data) <= MAX_ATTACHMENT_BYTES)


def _bodies(cover: Mapping[str, Any], names: list[str], display: str) -> tuple[str, str]:
    lines = [str(cover.get("text", ""))]
    if names:
        lines.append("Attached: " + ", ".join(names))
    lines.append(f"Sent by {display} through CellScribe after an approver confirmed it.")
    page = "".join(f"<p>{html.escape(each)}</p>" for each in lines)
    return "\n\n".join(lines), page


def _recipient_rows(found: list[dict[str, Any]], domains: list[str]) -> tuple[Mapping[str, Any], ...]:
    return tuple(
        {
            "label": each["label"],
            "address": None,
            "list_id": each.get("list_id"),
            "member_count": each["count"],
            "external": any(recipients.is_outside(one, domains) for one in each.get("addresses", [])),
        }
        for each in found
    )


async def render_pack(
    session: AsyncSession, storage: Storage, workspace: UUID, row: Mapping[str, Any]
) -> Rendered:
    pack = (row["structure"] or {}).get("pack", {})
    cover = pack.get("cover_note", {})
    attachments = await _files(storage, workspace, row)
    text, page = _bodies(cover, [each.filename for each in attachments], await reads.display_name(session))
    found = list(pack.get("recipients", []))
    domains = await recipients.inside_domains(session)
    check = cover.get("check", {})
    return Rendered(
        str(row["title"]),
        text,
        page,
        attachments,
        int(check.get("matched", 0)),
        int(check.get("total", 0)),
        f"sha256:{row['content_hash']}",
        _recipient_rows(found, domains),
        tuple(recipients.addresses_of(found)),
    )


# The message of an approved pack, built once for the outgoing read and the send job, so they never differ.
