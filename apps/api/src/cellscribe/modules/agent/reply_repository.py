from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects import postgresql as pg
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7

REPLY = text(
    "SELECT id, run_id, message_id, kind, state, release, approval_id, version, sent_at "
    "FROM agent.reply WHERE id = :id"
)
BY_RUN = text("SELECT id FROM agent.reply WHERE run_id = :run AND kind = :kind")
LOCKED = text("SELECT state FROM agent.reply WHERE id = :id FOR UPDATE")
DRAFT = text(
    "SELECT draft_version, subject, body ->> 'text' AS body, content_hash, number_check, written_kind, "
    "written_by, created_at, facts_packet_id, recipient_list_ids FROM agent.draft "
    "WHERE reply_id = :id ORDER BY draft_version DESC LIMIT 1"
)
STATE = text(
    "UPDATE agent.reply SET state = :state, "
    "sent_at = CASE WHEN CAST(:state AS text) = 'sent' THEN now() ELSE sent_at END "
    "WHERE id = :id AND state = :was"
)
NEW_VERSION = text(
    "INSERT INTO agent.draft (id, workspace_id, run_id, reply_id, draft_version, kind, recipient_list_ids, "
    "subject, body, facts_packet_id, number_check, content_hash, written_kind, written_by) "
    "SELECT :id, workspace_id, run_id, reply_id, draft_version + 1, kind, recipient_list_ids, subject, "
    ":body, facts_packet_id, :check, :hash, 'person', :by FROM agent.draft "
    "WHERE reply_id = :reply AND draft_version = :version"
).bindparams(bindparam("body", type_=pg.JSONB()), bindparam("check", type_=pg.JSONB()))
BUMP = text("UPDATE agent.reply SET version = version + 1 WHERE id = :id RETURNING version")


@dataclass(frozen=True)
class ReplyRow:
    id: UUID
    run_id: UUID
    message_id: UUID
    kind: str
    state: str
    release: str
    approval_id: UUID | None
    version: int
    sent_at: datetime | None


@dataclass(frozen=True)
class DraftRow:
    draft_version: int
    subject: str
    body: str
    content_hash: str
    number_check: dict[str, Any]
    written_kind: str
    written_by: UUID | None
    created_at: datetime
    facts_packet_id: UUID | None
    recipient_list_ids: list[UUID]


async def get_reply(session: AsyncSession, reply_id: UUID, *, lock: bool = False) -> ReplyRow | None:
    if lock:
        await session.execute(LOCKED, {"id": reply_id})
    found = (await session.execute(REPLY, {"id": reply_id})).mappings().first()
    return None if found is None else ReplyRow(**dict(found))


async def find_for_run(session: AsyncSession, run_id: UUID, kind: str) -> ReplyRow | None:
    found = await session.scalar(BY_RUN, {"run": run_id, "kind": kind})
    return None if found is None else await get_reply(session, found)


async def latest_draft(session: AsyncSession, reply_id: UUID) -> DraftRow | None:
    found = (await session.execute(DRAFT, {"id": reply_id})).mappings().first()
    if found is None:
        return None
    values = dict(found)
    values["subject"] = values["subject"] or ""
    values["body"] = values["body"] or ""
    values["number_check"] = values["number_check"] or {}
    return DraftRow(**values)


async def change_state(session: AsyncSession, reply_id: UUID, was: str, state: str) -> bool:
    done = await session.execute(STATE, {"id": reply_id, "was": was, "state": state})
    return bool(done.rowcount == 1)  # type: ignore[attr-defined]


async def write_version(
    session: AsyncSession, reply_id: UUID, current: DraftRow, edit: dict[str, Any]
) -> int:
    values = {"id": uuid7(), "reply": reply_id, "version": current.draft_version, **edit}
    await session.execute(NEW_VERSION, values)
    return int((await session.execute(BUMP, {"id": reply_id})).scalar_one())


# SQL of the reply and its draft versions: read the latest, move the state, write an edit as a new version.
