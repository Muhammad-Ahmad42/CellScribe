import json
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.intake.sources.cursor import Position

DEFAULT_STALE_HOURS = 26.0
SOURCES = text(
    "SELECT s.id, s.kind, s.name, s.paused_at, s.paused_by, pu.display_name AS paused_by_name, "
    "s.usual_arrival, s.version, s.created_at, CASE WHEN s.kind = 'mailbox' THEN 0 ELSE 1 END AS rank, "
    "m.id AS mailbox_id, m.address, m.kind AS mailbox_kind, m.state AS mailbox_state, m.state_since, "
    "(SELECT max(g.received_at) FROM intake.mail_message g "
    "WHERE g.workspace_id = core.current_workspace() AND g.mailbox_id = m.id) AS last_received_at, "
    "f.id AS file_id, f.name AS file_name, f.received_at AS file_received_at, f.uploaded_by, "
    "fu.display_name AS uploaded_by_name, f.state AS file_state, f.failure_code, f.failure_trace, "
    "l.id AS load_id, l.health_score, l.rows_rejected, l.columns_unmapped, s.last_test "
    "FROM intake.source s LEFT JOIN core.app_user pu ON pu.id = s.paused_by "
    "LEFT JOIN intake.mailbox m ON m.workspace_id = s.workspace_id AND m.id = s.mailbox_id "
    "LEFT JOIN LATERAL (SELECT * FROM intake.file f WHERE f.workspace_id = s.workspace_id "
    "AND f.source_id = s.id ORDER BY f.received_at DESC, f.id DESC LIMIT 1) f ON true "
    "LEFT JOIN core.app_user fu ON fu.id = f.uploaded_by "
    "LEFT JOIN LATERAL (SELECT * FROM intake.load l WHERE l.workspace_id = s.workspace_id "
    "AND l.file_id = f.id ORDER BY l.started_at DESC, l.id DESC LIMIT 1) l ON true "
    "WHERE s.workspace_id = core.current_workspace() "
    "AND (CAST(:one AS uuid) IS NULL OR s.id = CAST(:one AS uuid)) "
    "AND (CAST(:after_at AS timestamptz) IS NULL OR (CASE WHEN s.kind = 'mailbox' THEN 0 ELSE 1 END, "
    "s.created_at, s.id) > (CAST(:after_rank AS integer), CAST(:after_at AS timestamptz), "
    "CAST(:after_id AS uuid))) ORDER BY rank, s.created_at, s.id LIMIT :limit"
)
STALE = text(
    "SELECT (SELECT f.received_at FROM intake.load l JOIN intake.file f ON f.workspace_id = l.workspace_id "
    "AND f.id = l.file_id WHERE l.workspace_id = core.current_workspace() "
    "AND l.state IN ('loaded', 'superseded') "
    "ORDER BY f.received_at DESC LIMIT 1) AS last_file_at, "
    "(SELECT to_char(min(s.usual_arrival), 'HH24:MI') FROM intake.source s "
    "WHERE s.workspace_id = core.current_workspace()) AS usual_at, "
    "(SELECT b.stale_after_hours FROM core.current_workspace_basics() b) AS hours"
)
LOCK = text(
    "SELECT kind, version, paused_at, paused_by, to_char(usual_arrival, 'HH24:MI') AS usual_arrival, "
    "mailbox_id FROM intake.source "
    "WHERE id = :id AND workspace_id = core.current_workspace() FOR UPDATE"
)
CHANGE = text(
    "UPDATE intake.source SET paused_at = :paused_at, paused_by = :paused_by, "
    "usual_arrival = CAST(:usual_arrival AS time), version = version + 1 "
    "WHERE id = :id AND workspace_id = core.current_workspace()"
)
MAILBOX_STATE = text(
    "UPDATE intake.mailbox SET state = :to_state, state_since = now(), version = version + 1 "
    "WHERE id = :id AND workspace_id = core.current_workspace() AND state = :from_state"
)
ZONE = text(
    "SELECT COALESCE((SELECT z.time_zone FROM core.workspace_zone z "
    "WHERE z.workspace_id = core.current_workspace() AND z.effective_on <= (now() AT TIME ZONE 'UTC')::date "
    "ORDER BY z.effective_on DESC LIMIT 1), (SELECT w.time_zone FROM core.workspace w "
    "WHERE w.id = core.current_workspace()), 'UTC')"
)
MISSING_MAILBOX_SOURCES = text(
    "SELECT m.id FROM intake.mailbox m WHERE m.workspace_id = core.current_workspace() "
    "AND m.kind = 'routing' AND NOT EXISTS (SELECT 1 FROM intake.source s "
    "WHERE s.workspace_id = m.workspace_id AND s.mailbox_id = m.id) ORDER BY m.created_at, m.id"
)
ADD_MAILBOX_SOURCE = text(
    "INSERT INTO intake.source (id, workspace_id, kind, name, mailbox_id) "
    "VALUES (:id, core.current_workspace(), 'mailbox', :name, :mailbox_id) "
    "ON CONFLICT (workspace_id, mailbox_id) WHERE kind = 'mailbox' DO NOTHING"
)
LAST_TEST = text(
    "UPDATE intake.source SET last_test = CAST(:body AS jsonb) "
    "WHERE id = :id AND workspace_id = core.current_workspace()"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), core.current_user_id()::text, 'source.updated', :target, "
    "CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class Locked:
    kind: str
    version: int
    paused_at: datetime | None
    paused_by: UUID | None
    usual_arrival: str | None
    mailbox_id: UUID | None


async def read_sources(
    session: AsyncSession, after: Position | None, limit: int, one: UUID | None = None
) -> list[dict[str, object]]:
    values = {
        "one": one,
        "after_rank": None if after is None else after.rank,
        "after_at": None if after is None else after.created_at,
        "after_id": None if after is None else after.id,
        "limit": limit,
    }
    return [dict(row) for row in (await session.execute(SOURCES, values)).mappings()]


@dataclass(frozen=True)
class FreshnessFacts:
    last_file_at: datetime | None
    usual_at: str | None
    hours: float


async def freshness(session: AsyncSession) -> FreshnessFacts:
    row = (await session.execute(STALE)).one()
    hours = float(row.hours) if row.hours is not None else DEFAULT_STALE_HOURS
    return FreshnessFacts(row.last_file_at, row.usual_at, hours)


async def workspace_zone(session: AsyncSession) -> str:
    return str(await session.scalar(ZONE))


async def lock_source(session: AsyncSession, source_id: UUID) -> Locked | None:
    row = (await session.execute(LOCK, {"id": source_id})).first()
    return None if row is None else Locked(**row._asdict())


async def change_source(
    session: AsyncSession,
    source_id: UUID,
    paused_at: datetime | None,
    paused_by: UUID | None,
    arrival: str | None,
) -> None:
    values = {"id": source_id, "paused_at": paused_at, "paused_by": paused_by, "usual_arrival": arrival}
    await session.execute(CHANGE, values)


async def move_mailbox(session: AsyncSession, mailbox_id: UUID, from_state: str, to_state: str) -> None:
    await session.execute(MAILBOX_STATE, {"id": mailbox_id, "from_state": from_state, "to_state": to_state})


async def record_update(session: AsyncSession, source_id: UUID, detail: Mapping[str, object]) -> None:
    values = {"target": f"intake.source:{source_id}", "detail": json.dumps(detail)}
    await session.execute(AUDIT, values)


async def add_missing_mailbox_sources(session: AsyncSession, name: str) -> int:
    missing = list(await session.scalars(MISSING_MAILBOX_SOURCES))
    for mailbox_id in missing:
        await session.execute(ADD_MAILBOX_SOURCE, {"id": uuid7(), "name": name, "mailbox_id": mailbox_id})
    return len(missing)


async def record_last_test(session: AsyncSession, source_id: UUID, body: str) -> None:
    await session.execute(LAST_TEST, {"id": source_id, "body": body})


# Intake's source reads and writes: the list with its joins, the lock, the change, the last test, the zone.
