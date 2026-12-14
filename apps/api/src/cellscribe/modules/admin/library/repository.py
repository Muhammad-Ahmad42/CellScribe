from dataclasses import dataclass
from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import Row, bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

COLUMNS = (
    "a.id, a.version, a.cause_code, a.title, coalesce(a.owner, '') AS owner, a.reference, a.hints, "
    "a.written_by, a.written_at, a.retired_at, a.retired_by, f.written_by AS first_by, "
    "f.written_at AS first_at"
)
FROM = (
    "FROM ai.action a JOIN ai.action f ON f.workspace_id = a.workspace_id AND f.id = a.id AND f.version = 1 "
    "WHERE a.workspace_id = core.current_workspace() AND a.superseded_at IS NULL"
)
LIST = text(
    f"SELECT {COLUMNS} {FROM} AND (:retired OR a.retired_at IS NULL) "
    "ORDER BY a.cause_code, lower(a.title), a.id LIMIT :limit"
)
ONE = text(f"SELECT {COLUMNS} {FROM} AND a.id = :id FOR UPDATE OF a")
TAKEN = text(
    "SELECT 1 FROM ai.action WHERE workspace_id = core.current_workspace() AND cause_code = :cause "
    "AND lower(title) = lower(:title) AND superseded_at IS NULL AND retired_at IS NULL AND id <> :id"
)
SUPERSEDE = text(
    "UPDATE ai.action SET superseded_at = now() WHERE workspace_id = core.current_workspace() "
    "AND id = :id AND version = :version AND superseded_at IS NULL"
)
INSERT = text(
    "INSERT INTO ai.action (id, version, workspace_id, cause_code, title, owner, reference, hints, "
    "written_by, retired_at, retired_by) VALUES (:id, :version, core.current_workspace(), :cause, :title, "
    "CAST(:owner AS text), CAST(:reference AS text), :hints, :user, CAST(:retired_at AS timestamptz), "
    "CAST(:retired_by AS uuid))"
).bindparams(bindparam("hints", type_=JSONB()))
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), coalesce(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))
COUNT = text(
    "SELECT count(*) FROM ai.action WHERE workspace_id = core.current_workspace() "
    "AND superseded_at IS NULL AND retired_at IS NULL"
)


@dataclass(frozen=True)
class ActionRow:
    id: UUID
    version: int
    cause_code: str
    title: str
    owner: str
    reference: str | None
    hints: list[dict[str, str]]
    written_by: UUID | None
    written_at: datetime
    retired_at: datetime | None
    retired_by: UUID | None
    first_by: UUID | None
    first_at: datetime


def _row(r: Row[Any]) -> ActionRow:
    return ActionRow(
        r.id,
        r.version,
        r.cause_code,
        r.title,
        r.owner,
        r.reference,
        list(r.hints or []),
        r.written_by,
        r.written_at,
        r.retired_at,
        r.retired_by,
        r.first_by,
        r.first_at,
    )


async def list_actions(session: AsyncSession, retired: bool, limit: int) -> list[ActionRow]:
    rows = (await session.execute(LIST, {"retired": retired, "limit": limit})).all()
    return [_row(each) for each in rows]


async def current(session: AsyncSession, action_id: UUID) -> ActionRow | None:
    found = (await session.execute(ONE, {"id": action_id})).first()
    return None if found is None else _row(found)


async def title_taken(session: AsyncSession, action_id: UUID, cause: str, title: str) -> bool:
    found = await session.scalar(TAKEN, {"id": action_id, "cause": cause, "title": title})
    return found is not None


async def supersede(session: AsyncSession, action_id: UUID, version: int) -> None:
    await session.execute(SUPERSEDE, {"id": action_id, "version": version})


@dataclass(frozen=True)
class NewVersion:
    id: UUID
    version: int
    cause_code: str
    title: str
    owner: str
    reference: str | None
    hints: list[dict[str, str]]
    user: UUID
    retired_at: datetime | None = None
    retired_by: UUID | None = None


async def insert_version(session: AsyncSession, new: NewVersion) -> None:
    await session.execute(
        INSERT,
        {
            "id": new.id,
            "version": new.version,
            "cause": new.cause_code,
            "title": new.title,
            "owner": new.owner,
            "reference": new.reference,
            "hints": new.hints,
            "user": new.user,
            "retired_at": new.retired_at,
            "retired_by": new.retired_by,
        },
    )


async def count_offered(session: AsyncSession) -> int:
    return int(await session.scalar(COUNT) or 0)


async def audit(session: AsyncSession, action: str, action_id: UUID, detail: dict[str, object]) -> None:
    target = f"ai.action:{action_id}"
    await session.execute(AUDIT, {"action": action, "target": target, "detail": detail})


# J13 database calls: the current version of each action, title checks and new versions.
