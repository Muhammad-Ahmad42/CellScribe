from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Text

from cellscribe.core.ids import uuid7
from cellscribe.modules.intake.gate.files import Checked

MESSAGE = text(
    "SELECT id, thread_id, mailbox_id, from_addr, received_at, auth, headers, raw_key, gate "
    "FROM intake.mail_message WHERE id = :id AND workspace_id = core.current_workspace()"
)
LOCK = text(
    "SELECT gate FROM intake.mail_message WHERE id = :id AND workspace_id = core.current_workspace() "
    "FOR UPDATE"
)
FILL = text(
    "UPDATE intake.mail_message SET subject = :subject, from_name = :from_name, body_masked = :body, "
    "gate = :gate, gated_at = now() WHERE id = :id AND workspace_id = core.current_workspace() "
    "AND gate IS NULL"
)
THREAD_SUBJECT = text(
    "UPDATE intake.mail_thread SET subject = :subject WHERE id = :id "
    "AND workspace_id = core.current_workspace() AND (subject IS NULL OR subject = '')"
)
ATTACHMENT = text(
    "INSERT INTO intake.attachment (id, workspace_id, message_id, name, media_type, size_bytes, sha256, "
    "scan, verdict, threat_name, object_key) VALUES (:id, core.current_workspace(), :message, :name, "
    ":media_type, :size_bytes, :sha256, :scan, :verdict, :threat_name, :object_key)"
)
HOLD = text(
    "INSERT INTO intake.hold (id, workspace_id, message_id, stage, reason_codes) "
    "VALUES (:id, core.current_workspace(), :message, 'gate', :reasons) "
    "ON CONFLICT (workspace_id, message_id) WHERE released_at IS NULL AND deleted_at IS NULL "
    "DO NOTHING RETURNING id"
).bindparams(bindparam("reasons", type_=ARRAY(Text())))
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), 'system', :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


@dataclass(frozen=True)
class MessageRow:
    id: UUID
    thread_id: UUID
    mailbox_id: UUID
    from_addr: str
    received_at: datetime
    auth: dict[str, object]
    headers: dict[str, object]
    raw_key: str
    gate: str | None


async def message_by_id(session: AsyncSession, message_id: UUID) -> MessageRow | None:
    row = (await session.execute(MESSAGE, {"id": message_id})).first()
    return None if row is None else MessageRow(**row._asdict())


async def lock_ungated(session: AsyncSession, message_id: UUID) -> bool:
    row = (await session.execute(LOCK, {"id": message_id})).first()
    return row is not None and row.gate is None


@dataclass(frozen=True)
class Filled:
    subject: str | None
    from_name: str | None
    body: str | None
    gate: str


async def fill_message(session: AsyncSession, row: MessageRow, filled: Filled) -> None:
    values = {"id": row.id, "subject": filled.subject, "from_name": filled.from_name}
    await session.execute(FILL, {**values, "body": filled.body, "gate": filled.gate})
    if filled.subject:
        await session.execute(THREAD_SUBJECT, {"subject": filled.subject, "id": row.thread_id})


async def add_attachments(session: AsyncSession, message_id: UUID, files: tuple[Checked, ...]) -> None:
    for file in files:
        values = {"id": uuid7(), "message": message_id, **file.__dict__}
        await session.execute(ATTACHMENT, values)


async def add_hold(session: AsyncSession, message_id: UUID, reasons: tuple[str, ...]) -> UUID | None:
    found = await session.scalar(HOLD, {"id": uuid7(), "message": message_id, "reasons": list(reasons)})
    return found if isinstance(found, UUID) else None


async def audit(session: AsyncSession, action: str, message_id: UUID, detail: dict[str, object]) -> None:
    values = {"action": action, "target": f"intake.mail_message:{message_id}", "detail": detail}
    await session.execute(AUDIT, values)


# The gate's reads and writes on the message, its attachments and its hold, all under the job's workspace.
