from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.intake.gate.sender import authentication_passes

MESSAGE = text(
    "SELECT id, thread_id, from_addr, from_name, coalesce(subject, '') AS subject, "
    "coalesce(body_masked, '') AS body, received_at, gate, internet_message_id, headers, auth "
    "FROM intake.mail_message WHERE id = :id AND workspace_id = core.current_workspace()"
)
RELEASED = text(
    "SELECT EXISTS (SELECT 1 FROM intake.hold WHERE message_id = :id "
    "AND workspace_id = core.current_workspace() "
    "AND released_at IS NOT NULL AND deleted_at IS NULL)"
)
ATTACHMENTS = text(
    "SELECT a.name, a.media_type, a.size_bytes AS bytes, a.scan, a.file_id AS load_id "
    "FROM intake.attachment a WHERE a.message_id = :id AND a.workspace_id = core.current_workspace() "
    "ORDER BY a.name"
)
AUTOMATIC_PRECEDENCE = frozenset({"bulk", "list", "junk"})


@dataclass(frozen=True)
class AgentMessage:
    message_id: UUID
    thread_id: UUID
    from_addr: str
    from_name: str | None
    subject: str
    body: str
    received_at: datetime
    gate: str | None
    internet_message_id: str
    references: str
    automatic: bool
    in_reply_to: str = ""


@dataclass(frozen=True)
class AgentAttachment:
    name: str
    media_type: str
    size_bytes: int
    scan: str


def _header(headers: dict[str, str], name: str) -> str | None:
    return headers.get(name.replace("-", "_")) or headers.get(name)


def is_automatic(headers: dict[str, str], auth: dict[str, object]) -> bool:
    submitted = str(_header(headers, "auto-submitted") or "no").strip().lower()
    precedence = str(_header(headers, "precedence") or "").strip().lower()
    empty_return = not str(auth.get("envelope_from") or "").strip()
    listed = _header(headers, "list-id") is not None
    return submitted != "no" or precedence in AUTOMATIC_PRECEDENCE or listed or empty_return


async def effective_gate(session: AsyncSession, found: RowMapping) -> str | None:
    gate = found["gate"]
    if gate != "quarantine":
        return None if gate is None else str(gate)
    auth = found["auth"] or {}
    results = auth.get("results") if isinstance(auth, dict) else None
    signed = isinstance(results, str) and authentication_passes(results, str(found["from_addr"]))
    released = bool(await session.scalar(RELEASED, {"id": found["id"]}))
    return "pass" if signed and released else "quarantine"


async def read_message(session: AsyncSession, message_id: UUID) -> AgentMessage | None:
    found = (await session.execute(MESSAGE, {"id": message_id})).mappings().first()
    if found is None:
        return None
    headers = found["headers"] or {}
    references = str(headers.get("references") or "").strip()
    automatic = is_automatic(headers, found["auth"])
    return AgentMessage(
        found["id"],
        found["thread_id"],
        found["from_addr"],
        found["from_name"],
        found["subject"],
        found["body"],
        found["received_at"],
        await effective_gate(session, found),
        found["internet_message_id"],
        references,
        automatic,
        str(_header(headers, "in-reply-to") or "").strip(),
    )


async def read_attachments(session: AsyncSession, message_id: UUID) -> list[AgentAttachment]:
    rows = (await session.execute(ATTACHMENTS, {"id": message_id})).mappings().all()
    return [AgentAttachment(each["name"], each["media_type"], each["bytes"], each["scan"]) for each in rows]


# What the email agent reads from intake: a message with its masked text and thread headers, and its files.
