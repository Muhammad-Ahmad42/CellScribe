from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Text

HOLDS = text(
    "SELECT h.id AS hold_id, h.message_id, h.stage, h.reason_codes, h.held_at, h.released_by, "
    "h.released_at, m.from_addr, m.from_name, m.subject, m.received_at, m.gate, m.raw_key, "
    "m.auth ->> 'results' AS auth_results, "
    "CASE WHEN :with_body THEN m.body_masked END AS body_masked, m.body_removed_at, "
    "(SELECT count(*) FROM intake.attachment a WHERE a.workspace_id = h.workspace_id "
    "AND a.message_id = h.message_id) AS attachment_count "
    "FROM intake.hold h JOIN intake.mail_message m "
    "ON m.workspace_id = h.workspace_id AND m.id = h.message_id "
    "WHERE h.workspace_id = core.current_workspace() AND h.deleted_at IS NULL "
    "AND (CAST(:message AS uuid) IS NULL OR h.message_id = CAST(:message AS uuid)) "
    "AND (NOT :open_only OR h.released_at IS NULL) "
    "AND (CAST(:at AS timestamptz) IS NULL "
    "OR (h.held_at, h.id) < (CAST(:at AS timestamptz), CAST(:after AS uuid))) "
    "ORDER BY (h.released_at IS NULL) DESC, h.held_at DESC, h.id DESC LIMIT :limit"
)
OPEN_TOTAL = text(
    "SELECT count(*) FROM intake.hold WHERE workspace_id = core.current_workspace() "
    "AND released_at IS NULL AND deleted_at IS NULL"
)
LATEST = text(
    "SELECT released_by, released_at, deleted_by, deleted_at FROM intake.hold "
    "WHERE workspace_id = core.current_workspace() AND message_id = :message "
    "ORDER BY held_at DESC, id DESC LIMIT 1"
)
ATTACHMENTS = text(
    "SELECT name, media_type, size_bytes, scan, verdict, threat_name, object_key FROM intake.attachment "
    "WHERE workspace_id = core.current_workspace() AND message_id = :message ORDER BY name, id"
)
RELEASE = text(
    "UPDATE intake.hold h SET released_by = :user, released_at = now() "
    "WHERE h.workspace_id = core.current_workspace() AND h.id = :hold "
    "AND h.released_at IS NULL AND h.deleted_at IS NULL AND NOT ('infected' = ANY (h.reason_codes)) "
    "AND NOT ('scan_unavailable' = ANY (h.reason_codes)) "
    "AND (NOT ('archive_limits' = ANY (h.reason_codes)) OR EXISTS (SELECT 1 FROM intake.attachment b "
    "WHERE b.workspace_id = h.workspace_id AND b.message_id = h.message_id "
    "AND b.verdict = 'archive_limits')) "
    "AND NOT EXISTS (SELECT 1 FROM intake.attachment c WHERE c.workspace_id = h.workspace_id "
    "AND c.message_id = h.message_id AND (c.scan <> 'clean' OR c.verdict = 'not_checked')) "
    "AND NOT EXISTS (SELECT 1 FROM intake.attachment a WHERE a.workspace_id = h.workspace_id "
    "AND a.message_id = h.message_id AND (a.verdict = 'infected' OR a.scan = 'infected')) "
    "RETURNING h.released_at"
)
DELETE = text(
    "UPDATE intake.hold SET deleted_by = :user, deleted_at = now() "
    "WHERE workspace_id = core.current_workspace() AND id = :hold "
    "AND released_at IS NULL AND deleted_at IS NULL RETURNING deleted_at"
)
CLEAR_KEYS = text(
    "UPDATE intake.attachment SET object_key = NULL WHERE workspace_id = core.current_workspace() "
    "AND message_id = :message AND object_key IS NOT NULL"
)
SENDER_LISTED = text(
    "SELECT EXISTS (SELECT 1 FROM intake.sender_allowlist WHERE workspace_id = core.current_workspace() "
    "AND pattern = ANY (:patterns))"
).bindparams(bindparam("patterns", type_=ARRAY(Text())))


@dataclass(frozen=True)
class HoldRow:
    hold_id: UUID
    message_id: UUID
    stage: str
    reason_codes: list[str]
    held_at: datetime
    released_by: UUID | None
    released_at: datetime | None
    from_addr: str
    from_name: str | None
    subject: str | None
    received_at: datetime
    gate: str | None
    raw_key: str
    auth_results: str | None
    body_masked: str | None
    body_removed_at: datetime | None
    attachment_count: int


@dataclass(frozen=True)
class AttachmentRow:
    name: str
    media_type: str
    size_bytes: int
    scan: str
    verdict: str | None
    threat_name: str | None
    object_key: str | None


@dataclass(frozen=True)
class Handled:
    released_by: UUID | None
    released_at: datetime | None
    deleted_by: UUID | None
    deleted_at: datetime | None


@dataclass(frozen=True)
class Window:
    message: UUID | None = None
    open_only: bool = True
    with_body: bool = False
    after: tuple[datetime, UUID] | None = None
    limit: int = 1


async def holds(session: AsyncSession, window: Window) -> list[HoldRow]:
    values = {
        "message": window.message,
        "open_only": window.open_only,
        "with_body": window.with_body,
        "at": window.after[0] if window.after else None,
        "after": window.after[1] if window.after else None,
        "limit": window.limit,
    }
    return [HoldRow(**row._asdict()) for row in (await session.execute(HOLDS, values)).all()]


async def open_total(session: AsyncSession) -> int:
    return int(await session.scalar(OPEN_TOTAL) or 0)


async def latest_outcome(session: AsyncSession, message: UUID) -> Handled | None:
    row = (await session.execute(LATEST, {"message": message})).first()
    return None if row is None else Handled(**row._asdict())


async def attachments(session: AsyncSession, message: UUID) -> list[AttachmentRow]:
    rows = (await session.execute(ATTACHMENTS, {"message": message})).all()
    return [AttachmentRow(**row._asdict()) for row in rows]


async def release(session: AsyncSession, hold: UUID, user: UUID) -> datetime | None:
    found = await session.scalar(RELEASE, {"hold": hold, "user": user})
    return found if isinstance(found, datetime) else None


async def mark_deleted(session: AsyncSession, hold: UUID, user: UUID) -> bool:
    return (await session.execute(DELETE, {"hold": hold, "user": user})).first() is not None


async def clear_object_keys(session: AsyncSession, message: UUID) -> None:
    await session.execute(CLEAR_KEYS, {"message": message})


async def sender_listed(session: AsyncSession, patterns: list[str]) -> bool:
    return bool(await session.scalar(SENDER_LISTED, {"patterns": patterns}))


# The held emails' table access: one keyset query for list and detail, the outcome updates, the files.
