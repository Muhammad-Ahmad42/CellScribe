import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, time
from typing import Any
from uuid import UUID

from sqlalchemy import TextClause, text
from sqlalchemy.ext.asyncio import AsyncSession

COLUMNS = (
    "s.id, s.name, s.cadence, s.at_local, s.weekday, s.month_day, s.scope, s.recipient_list_id, "
    "l.name AS list_name, s.formats, s.pdf_theme, s.waits_for, s.wait_minutes, s.next_due_at, s.paused_at, "
    "s.paused_by, s.version"
)
FROM = (
    "FROM delivery.schedule s JOIN delivery.recipient_list l ON l.workspace_id = s.workspace_id "
    "AND l.id = s.recipient_list_id WHERE s.workspace_id = core.current_workspace()"
)
PAGE = text(
    f"SELECT {COLUMNS} {FROM} ORDER BY (s.paused_at IS NOT NULL), s.next_due_at NULLS LAST, s.id "
    "OFFSET :offset LIMIT :limit"
)
ONE = text(f"SELECT {COLUMNS} {FROM} AND s.id = :id")
LOCK = text(f"SELECT {COLUMNS} {FROM} AND s.id = :id FOR UPDATE OF s")
TOTAL = text("SELECT count(*) FROM delivery.schedule WHERE workspace_id = core.current_workspace()")
INSERT = text(
    "INSERT INTO delivery.schedule (id, workspace_id, name, cadence, at_local, weekday, month_day, scope, "
    "recipient_list_id, formats, pdf_theme, waits_for, wait_minutes, next_due_at, created_by) VALUES "
    "(:id, core.current_workspace(), :name, :cadence, :at_local, :weekday, :month_day, "
    "CAST(:scope AS jsonb), :list, CAST(:formats AS text[]), :theme, CAST(:waits AS uuid[]), :wait, :due, "
    "core.current_user_id())"
)
UPDATE = text(
    "UPDATE delivery.schedule SET name = :name, cadence = :cadence, at_local = :at_local, "
    "weekday = :weekday, month_day = :month_day, scope = CAST(:scope AS jsonb), recipient_list_id = :list, "
    "formats = CAST(:formats AS text[]), pdf_theme = :theme, waits_for = CAST(:waits AS uuid[]), "
    "wait_minutes = :wait, next_due_at = :due, version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
PAUSE = text(
    "UPDATE delivery.schedule SET paused_at = now(), paused_by = core.current_user_id(), next_due_at = NULL, "
    "version = version + 1 WHERE workspace_id = core.current_workspace() AND id = :id"
)
RESUME = text(
    "UPDATE delivery.schedule SET paused_at = NULL, paused_by = NULL, next_due_at = :due, "
    "version = version + 1 WHERE workspace_id = core.current_workspace() AND id = :id"
)
ADVANCE = text(
    "UPDATE delivery.schedule SET next_due_at = :due "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
LAST_REPORT = text(
    "SELECT id, sent_at FROM delivery.report WHERE workspace_id = core.current_workspace() "
    "AND schedule_id = :id AND status = 'sent' ORDER BY sent_at DESC LIMIT 1"
)
LINK_REPORT = text(
    "UPDATE delivery.report SET schedule_id = :schedule WHERE workspace_id = core.current_workspace() "
    "AND id = :id"
)
ACTIVE = text(
    "SELECT count(*) FROM delivery.schedule WHERE workspace_id = core.current_workspace() "
    "AND paused_at IS NULL"
)


@dataclass(frozen=True)
class Fields:
    name: str
    cadence: str
    at_local: time
    weekday: int | None
    month_day: int | None
    scope: Mapping[str, Any]
    list_id: UUID
    formats: Sequence[str]
    theme: str
    waits: Sequence[UUID]
    wait_minutes: int
    due: datetime | None


def _values(found: Fields) -> dict[str, Any]:
    return {
        "name": found.name,
        "cadence": found.cadence,
        "at_local": found.at_local,
        "weekday": found.weekday,
        "month_day": found.month_day,
        "scope": json.dumps(found.scope),
        "list": found.list_id,
        "formats": "{" + ",".join(found.formats) + "}",
        "theme": found.theme,
        "waits": "{" + ",".join(str(each) for each in found.waits) + "}",
        "wait": found.wait_minutes,
        "due": found.due,
    }


async def _rows(
    session: AsyncSession, statement: TextClause, values: Mapping[str, object]
) -> list[dict[str, Any]]:
    return [dict(each) for each in (await session.execute(statement, values)).mappings().all()]


async def page(session: AsyncSession, offset: int, limit: int) -> list[dict[str, Any]]:
    return await _rows(session, PAGE, {"offset": offset, "limit": limit})


async def total(session: AsyncSession) -> int:
    return int(await session.scalar(TOTAL) or 0)


async def get(session: AsyncSession, schedule_id: UUID, lock: bool = False) -> dict[str, Any] | None:
    found = await _rows(session, LOCK if lock else ONE, {"id": schedule_id})
    return found[0] if found else None


async def insert(session: AsyncSession, schedule_id: UUID, found: Fields) -> None:
    await session.execute(INSERT, {"id": schedule_id, **_values(found)})


async def update(session: AsyncSession, schedule_id: UUID, found: Fields) -> None:
    await session.execute(UPDATE, {"id": schedule_id, **_values(found)})


async def pause(session: AsyncSession, schedule_id: UUID) -> None:
    await session.execute(PAUSE, {"id": schedule_id})


async def resume(session: AsyncSession, schedule_id: UUID, due: datetime) -> None:
    await session.execute(RESUME, {"id": schedule_id, "due": due})


async def advance(session: AsyncSession, schedule_id: UUID, due: datetime) -> None:
    await session.execute(ADVANCE, {"id": schedule_id, "due": due})


async def last_report(session: AsyncSession, schedule_id: UUID) -> dict[str, Any] | None:
    found = await _rows(session, LAST_REPORT, {"id": schedule_id})
    return found[0] if found else None


async def link_report(session: AsyncSession, report_id: UUID, schedule_id: UUID) -> None:
    await session.execute(LINK_REPORT, {"id": report_id, "schedule": schedule_id})


async def active_count(session: AsyncSession) -> int:
    return int(await session.scalar(ACTIVE) or 0)


# Schedules' database access: rows with their list, writes, pause and resume, and the last sent report.
