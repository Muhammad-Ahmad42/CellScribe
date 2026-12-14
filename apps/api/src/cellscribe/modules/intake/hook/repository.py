from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.repository import ENQUEUE

RESOLVE = text("SELECT workspace_id, mailbox_id FROM intake.resolve_mailbox(:address)")
THREAD = text(
    "INSERT INTO intake.mail_thread (id, workspace_id, mailbox_id, thread_key) "
    "VALUES (:id, core.current_workspace(), :mailbox, :key) "
    "ON CONFLICT (mailbox_id, thread_key) DO UPDATE SET thread_key = EXCLUDED.thread_key RETURNING id"
)
MESSAGE = text(
    "INSERT INTO intake.mail_message (id, workspace_id, thread_id, mailbox_id, internet_message_id, "
    "from_addr, received_at, envelope_to, auth, headers, raw_key) "
    "VALUES (:id, core.current_workspace(), :thread, :mailbox, :message_id, :from_addr, now(), "
    ":envelope_to, :auth, :headers, :raw_key) "
    "ON CONFLICT (mailbox_id, internet_message_id) DO NOTHING RETURNING id"
).bindparams(bindparam("auth", type_=JSONB()), bindparam("headers", type_=JSONB()))


EXISTING = text(
    "SELECT auth ->> 'body_sha256' FROM intake.mail_message "
    "WHERE mailbox_id = :mailbox AND internet_message_id = :message_id"
)


async def stored_body_hash(session: AsyncSession, mailbox: UUID, message_id: str) -> str | None:
    found = await session.scalar(EXISTING, {"mailbox": mailbox, "message_id": message_id})
    return found if isinstance(found, str) else None


async def resolve(session: AsyncSession, address: str) -> tuple[UUID, UUID] | None:
    row = (await session.execute(RESOLVE, {"address": address})).first()
    return (row.workspace_id, row.mailbox_id) if row is not None else None


async def upsert_thread(session: AsyncSession, thread_id: UUID, mailbox: UUID, key: str) -> UUID:
    found = await session.scalar(THREAD, {"id": thread_id, "mailbox": mailbox, "key": key})
    if not isinstance(found, UUID):
        raise RuntimeError("the thread row did not come back")
    return found


async def insert_message(session: AsyncSession, values: dict[str, object]) -> UUID | None:
    found = await session.scalar(MESSAGE, values)
    return found if isinstance(found, UUID) else None


async def enqueue_gate(session: AsyncSession, message_id: UUID) -> None:
    payload = {"message_id": str(message_id)}
    await session.execute(ENQUEUE, {"kind": "gate", "payload": payload, "dedupe": f"gate:{message_id}"})


# The hook's SQL: the mailbox lookup, the thread upsert, the once-only message insert and the gate job.
