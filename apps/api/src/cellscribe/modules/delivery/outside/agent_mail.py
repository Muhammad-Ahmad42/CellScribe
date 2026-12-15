import re
from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.emails.render import HTML, TEXT, Rendered, clean
from cellscribe.modules.delivery.outside import recipients
from cellscribe.modules.delivery.reports import reads

DELIMITER = "-- "
LINK_LABEL = "Details in CellScribe"
MAX_SUBJECT = 150
MAX_CC = 50
REPLY_PREFIX = re.compile(r"^(?:re:\s*)+", re.IGNORECASE)
ADDRESS = re.compile(r"^[^\s<>,;\"]+@[^\s<>,;\"]+$")


@dataclass(frozen=True)
class ReplyValues:
    subject: str
    body: str
    workspace: str
    why: str
    link: str | None = None


@dataclass(frozen=True)
class QuestionValues:
    subject: str
    received: datetime
    question: str
    deadline: datetime | None
    workspace: str
    zone: str
    link: str | None = None


@dataclass(frozen=True)
class ListMembers:
    names: tuple[str, ...]
    addresses: tuple[str, ...]


def reply_subject(subject: str) -> str:
    plain = " ".join(clean(subject).split())
    return ("Re: " + REPLY_PREFIX.sub("", plain).strip())[:MAX_SUBJECT]


def blocks_of(body: str) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    for chunk in re.split(r"\n\s*\n", clean(body).strip()):
        lines = [each.strip() for each in chunk.splitlines() if each.strip()]
        if not lines:
            continue
        if all(each.startswith("- ") for each in lines):
            found.append({"kind": "ul", "lines": [each[2:].strip() for each in lines]})
        else:
            found.append({"kind": "p", "lines": lines})
    return found


def _plain(blocks: list[dict[str, Any]]) -> str:
    parts = [
        "\n".join(f"- {line}" for line in each["lines"]) if each["kind"] == "ul" else "\n".join(each["lines"])
        for each in blocks
    ]
    return "\n\n".join(parts)


def render_reply(values: ReplyValues) -> Rendered:
    blocks = blocks_of(values.body)
    shared = {
        "workspace": clean(values.workspace),
        "why": values.why,
        "link": values.link,
        "link_label": LINK_LABEL,
        "delimiter": DELIMITER,
    }
    text = TEXT.get_template("m6.txt").render({**shared, "body": _plain(blocks)})
    page = HTML.get_template("m6.html").render({**shared, "blocks": blocks})
    return Rendered(reply_subject(values.subject), text, page)


def _stamp(moment: datetime, zone: ZoneInfo) -> str:
    local = moment.astimezone(zone)
    return f"{local.day} {local:%b %Y} · {local:%H:%M}"


def _offset(moment: datetime, zone: ZoneInfo) -> str:
    raw = moment.astimezone(zone).strftime("%z")
    return f"{raw[:3]}:{raw[3:]}"


def render_question(values: QuestionValues) -> Rendered:
    zone = ZoneInfo(values.zone)
    where = clean(values.workspace)
    ends = "" if values.deadline is None else f", or there's no answer by {_stamp(values.deadline, zone)}"
    answer = (
        f"Reply to this email to answer. If CellScribe still can't tell{ends}, "
        f"a person in {where} picks it up."
    )
    shown = {
        "received": _stamp(values.received, zone),
        "question": values.question,
        "answer": answer,
        "link": values.link,
        "zone": values.zone,
        "offset": _offset(values.received, zone),
        "workspace": where,
        "delimiter": DELIMITER,
    }
    subject = reply_subject(values.subject)
    return Rendered(
        subject, TEXT.get_template("m7.txt").render(shown), HTML.get_template("m7.html").render(shown)
    )


async def list_members(session: AsyncSession, list_ids: list[UUID], sender: str) -> ListMembers:
    domains = await recipients.inside_domains(session)
    names: list[str] = []
    seen: dict[str, None] = {}
    for list_id in list_ids:
        found = await repository.recipient_list(session, list_id)
        if found is None or found["status"] != "approved":
            continue
        names.append(str(found["name"]))
        for address in await repository.list_addresses(session, list_id):
            lowered = address.strip().lower()
            if (
                ADDRESS.match(lowered)
                and not recipients.is_outside(lowered, domains)
                and lowered != sender.lower()
            ):
                seen[lowered] = None
    return ListMembers(tuple(names), tuple(seen)[:MAX_CC])


OPTIONS = text(
    "SELECT id, name FROM delivery.recipient_list WHERE workspace_id = core.current_workspace() "
    "AND kind = 'internal' AND status = 'approved' ORDER BY name, id"
)


async def approved_internal_lists(session: AsyncSession) -> list[tuple[UUID, str]]:
    return [(each[0], str(each[1])) for each in (await session.execute(OPTIONS)).all()]


async def workspace_name(session: AsyncSession) -> str:
    return await reads.display_name(session)


# The agent's emails: M6 (a thread reply) and M7 (the fixed question), and the approved list's members.
