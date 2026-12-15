from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.intake import repository
from cellscribe.modules.intake.effective_rules import effective_rules
from cellscribe.modules.intake.upload import repository as upload_repository
from cellscribe.modules.intake.upload.repository import NewFile

INGEST = "ingest"
AUDIT_ACTION = "file.received_by_mail"
CANDIDATES = text(
    "SELECT a.id, a.name, a.media_type, a.size_bytes, a.sha256, a.object_key, m.mailbox_id, mb.address "
    "FROM intake.attachment a JOIN intake.mail_message m ON m.workspace_id = a.workspace_id "
    "AND m.id = a.message_id JOIN intake.mailbox mb ON mb.workspace_id = m.workspace_id "
    "AND mb.id = m.mailbox_id WHERE a.message_id = :id AND a.workspace_id = core.current_workspace() "
    "AND a.scan = 'clean' AND a.verdict = 'allowed' AND a.object_key IS NOT NULL AND a.file_id IS NULL "
    "ORDER BY a.name, a.id"
)
SOURCE = text(
    "SELECT id FROM intake.source WHERE workspace_id = core.current_workspace() AND kind = 'mailbox' "
    "AND mailbox_id = :mailbox"
)
ADD_SOURCE = text(
    "INSERT INTO intake.source (id, workspace_id, kind, name, mailbox_id) "
    "VALUES (:id, core.current_workspace(), 'mailbox', :name, :mailbox) "
    "ON CONFLICT (workspace_id, mailbox_id) WHERE kind = 'mailbox' DO NOTHING"
)
EARLIER = text(
    "SELECT id FROM intake.file WHERE workspace_id = core.current_workspace() AND sha256 = :sha256"
)
LINK = text(
    "UPDATE intake.attachment SET file_id = :file WHERE id = :id AND workspace_id = core.current_workspace() "
    "AND file_id IS NULL"
)


@dataclass(frozen=True)
class MailedLoads:
    started: tuple[UUID, ...]
    already_known: tuple[UUID, ...]
    refused: int


async def _source(session: AsyncSession, mailbox: UUID, address: str) -> UUID:
    found = await session.scalar(SOURCE, {"mailbox": mailbox})
    if not isinstance(found, UUID):
        await session.execute(ADD_SOURCE, {"id": uuid7(), "name": address, "mailbox": mailbox})
        found = await session.scalar(SOURCE, {"mailbox": mailbox})
    if not isinstance(found, UUID):
        raise LookupError("the mailbox has no source")
    return found


async def _start(session: AsyncSession, new: NewFile) -> None:
    await upload_repository.insert_file(session, new)
    job = await repository.enqueue(session, INGEST, {"file_id": str(new.id)}, f"{INGEST}:{new.id}")
    await upload_repository.set_job(session, new.id, job)
    detail = {"sha256": new.sha256.hex(), "size_bytes": str(new.size_bytes), "name": new.name}
    await repository.audit(session, AUDIT_ACTION, new.id, detail)


async def start_mailed_loads(session: AsyncSession, message_id: UUID) -> MailedLoads:
    allowed = {rule.media_type: rule for rule in await effective_rules(session)}
    rows = (await session.execute(CANDIDATES, {"id": message_id})).all()
    started: list[UUID] = []
    known: list[UUID] = []
    refused = 0
    for row in rows:
        rule = allowed.get(row.media_type)
        if rule is None or not rule.allowed or row.size_bytes > rule.max_bytes or row.size_bytes <= 0:
            refused += 1
            continue
        earlier = await session.scalar(EARLIER, {"sha256": bytes(row.sha256)})
        if isinstance(earlier, UUID):
            await session.execute(LINK, {"id": row.id, "file": earlier})
            known.append(earlier)
            continue
        source = await _source(session, row.mailbox_id, row.address)
        new = NewFile(
            uuid7(), source, row.name, row.media_type, row.size_bytes, bytes(row.sha256), row.object_key, None
        )
        await _start(session, new)
        await session.execute(LINK, {"id": row.id, "file": new.id})
        started.append(new.id)
    return MailedLoads(tuple(started), tuple(known), refused)


# Hands a message's clean, allowed KPI attachments to intake's load: a file row and an ingest job each.
