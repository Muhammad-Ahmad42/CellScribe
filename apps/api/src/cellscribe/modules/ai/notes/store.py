import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

GET = text(
    "SELECT id, issue_id, facts_packet_id, none_reason, state, version, approved_version, run_id, "
    "created_at, updated_at FROM ai.note WHERE workspace_id = core.current_workspace() AND id = :id"
)
GET_LOCKED = text(
    "SELECT id, issue_id, facts_packet_id, none_reason, state, version, approved_version, run_id, "
    "created_at, updated_at FROM ai.note WHERE workspace_id = core.current_workspace() AND id = :id "
    "FOR UPDATE"
)
BY_ISSUES = text(
    "SELECT id, issue_id, facts_packet_id, none_reason, state, version, approved_version, run_id, "
    "created_at, updated_at FROM ai.note WHERE workspace_id = core.current_workspace() "
    "AND issue_id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
INSERT_NOTE = text(
    "INSERT INTO ai.note (id, workspace_id, issue_id, facts_packet_id, none_reason, state, run_id) "
    "VALUES (:id, core.current_workspace(), :issue, :packet, :none_reason, :state, :run)"
)
INSERT_VERSION = text(
    "INSERT INTO ai.note_version (workspace_id, note_id, version, body, content_hash, written_kind, "
    "written_by, actions) VALUES (core.current_workspace(), :note, :version, :body, :hash, :kind, :by, "
    ":actions)"
).bindparams(bindparam("body", type_=JSONB()), bindparam("actions", type_=JSONB()))
VERSION = text(
    "SELECT v.version, v.body, v.content_hash, v.written_kind, v.written_by, v.actions, v.created_at, "
    "u.display_name FROM ai.note_version v LEFT JOIN core.app_user u ON u.id = v.written_by "
    "WHERE v.workspace_id = core.current_workspace() AND v.note_id = :note ORDER BY v.version DESC LIMIT 1"
)
INSERT_CHECK = text(
    "INSERT INTO ai.number_check (id, workspace_id, note_id, attempt, matched, total, passed, mismatches, "
    "version) VALUES (:id, core.current_workspace(), :note, :attempt, :matched, :total, :passed, "
    ":mismatches, :version)"
).bindparams(bindparam("mismatches", type_=JSONB()))
CHECK = text(
    "SELECT matched, total, passed, mismatches FROM ai.number_check "
    "WHERE workspace_id = core.current_workspace() AND note_id = :note AND version = :version "
    "ORDER BY attempt DESC LIMIT 1"
)
ATTEMPTS = text(
    "SELECT COALESCE(max(attempt), 0) FROM ai.number_check "
    "WHERE workspace_id = core.current_workspace() AND note_id = :note"
)
BUMP = text(
    "UPDATE ai.note SET version = version + 1, updated_at = now(), state = COALESCE(:state, state), "
    "approved_version = COALESCE(:approved, approved_version) "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
ENQUEUE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES (core.current_workspace(), "
    "COALESCE(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


@dataclass(frozen=True)
class NoteRow:
    id: UUID
    issue_id: UUID
    facts_packet_id: UUID | None
    none_reason: str | None
    state: str
    version: int
    approved_version: int | None
    run_id: UUID | None
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class VersionRow:
    version: int
    body: dict[str, Any]
    content_hash: str
    written_kind: str
    written_by: UUID | None
    author_name: str | None
    actions: list[dict[str, Any]]
    created_at: datetime


@dataclass(frozen=True)
class CheckRow:
    matched: int
    total: int
    passed: bool
    mismatches: list[dict[str, Any]]


def note_of(row: Mapping[str, Any] | RowMapping) -> NoteRow:
    return NoteRow(**{name: row[name] for name in NoteRow.__dataclass_fields__})


async def get_note(session: AsyncSession, note_id: UUID, *, lock: bool = False) -> NoteRow | None:
    row = (await session.execute(GET_LOCKED if lock else GET, {"id": note_id})).mappings().first()
    return None if row is None else note_of(row)


async def notes_of_issues(session: AsyncSession, issue_ids: Sequence[UUID]) -> dict[UUID, NoteRow]:
    rows = (await session.execute(BY_ISSUES, {"ids": list(issue_ids)})).mappings().all()
    return {row["issue_id"]: note_of(row) for row in rows}


async def insert_note(session: AsyncSession, values: Mapping[str, object]) -> None:
    await session.execute(INSERT_NOTE, dict(values))


async def insert_version(session: AsyncSession, values: Mapping[str, object]) -> None:
    await session.execute(INSERT_VERSION, dict(values))


async def latest_version(session: AsyncSession, note_id: UUID) -> VersionRow | None:
    row = (await session.execute(VERSION, {"note": note_id})).mappings().first()
    if row is None:
        return None
    return VersionRow(
        row["version"],
        row["body"],
        row["content_hash"],
        row["written_kind"],
        row["written_by"],
        row["display_name"],
        row["actions"],
        row["created_at"],
    )


async def insert_check(session: AsyncSession, values: Mapping[str, object]) -> None:
    await session.execute(INSERT_CHECK, dict(values))


async def check_of(session: AsyncSession, note_id: UUID, version: int) -> CheckRow | None:
    row = (await session.execute(CHECK, {"note": note_id, "version": version})).mappings().first()
    return None if row is None else CheckRow(row["matched"], row["total"], row["passed"], row["mismatches"])


async def next_attempt(session: AsyncSession, note_id: UUID) -> int:
    return int(await session.scalar(ATTEMPTS, {"note": note_id}) or 0) + 1


async def bump(
    session: AsyncSession, note_id: UUID, state: str | None = None, approved: int | None = None
) -> None:
    await session.execute(BUMP, {"id": note_id, "state": state, "approved": approved})


async def enqueue(session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe: str) -> None:
    await session.execute(ENQUEUE, {"kind": kind, "payload": dict(payload), "dedupe": dedupe})


async def audit(session: AsyncSession, action: str, note_id: UUID, detail: Mapping[str, object]) -> None:
    body = json.loads(json.dumps(detail, default=str))
    await session.execute(AUDIT, {"action": action, "target": f"ai.note:{note_id}", "detail": body})


# The notes SQL: notes, their versions and number checks, the version bump, jobs and audit events.
