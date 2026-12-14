from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

MESSAGE = text(
    "SELECT id, thread_id, from_addr, from_name, coalesce(subject, '') AS subject, "
    "coalesce(body_masked, '') AS body, received_at, gate, internet_message_id, headers, auth "
    "FROM intake.mail_message WHERE id = :id AND workspace_id = core.current_workspace()"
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


@dataclass(frozen=True)
class AgentAttachment:
    name: str
    media_type: str
    size_bytes: int
    scan: str


def is_automatic(headers: dict[str, str], auth: dict[str, object]) -> bool:
    submitted = str(headers.get("auto-submitted") or "no").strip().lower()
    precedence = str(headers.get("precedence") or "").strip().lower()
    empty_return = not str(auth.get("envelope_from") or "").strip()
    return submitted != "no" or precedence in AUTOMATIC_PRECEDENCE or "list-id" in headers or empty_return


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
        found["gate"],
        found["internet_message_id"],
        references,
        automatic,
    )


async def read_attachments(session: AsyncSession, message_id: UUID) -> list[AgentAttachment]:
    rows = (await session.execute(ATTACHMENTS, {"id": message_id})).mappings().all()
    return [AgentAttachment(each["name"], each["media_type"], each["bytes"], each["scan"]) for each in rows]


# What the email agent reads from intake: a message with its masked text and thread headers, and its files.
