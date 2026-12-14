from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy import TextClause, text
from sqlalchemy.ext.asyncio import AsyncSession

COLUMNS = (
    "r.id, r.group_id, r.slot, r.operator, r.threshold, r.recipient_list_id, l.name AS list_name, r.state, "
    "r.last_fired_at, r.paused_at, r.paused_by, r.version"
)
FROM = (
    "FROM delivery.alert_rule r JOIN delivery.recipient_list l ON l.workspace_id = r.workspace_id "
    "AND l.id = r.recipient_list_id WHERE r.workspace_id = core.current_workspace()"
)
PAGE = text(
    f"SELECT {COLUMNS} {FROM} ORDER BY (r.paused_at IS NOT NULL), r.created_at, r.id "
    "OFFSET :offset LIMIT :limit"
)
ACTIVE = text(f"SELECT {COLUMNS} {FROM} AND r.paused_at IS NULL ORDER BY r.created_at, r.id")
ONE = text(f"SELECT {COLUMNS} {FROM} AND r.id = :id")
LOCK = text(f"SELECT {COLUMNS} {FROM} AND r.id = :id FOR UPDATE OF r")
TOTAL = text("SELECT count(*) FROM delivery.alert_rule WHERE workspace_id = core.current_workspace()")
EXISTS = text(
    "SELECT 1 FROM delivery.alert_rule WHERE workspace_id = core.current_workspace() AND group_id = :group "
    "AND slot = :slot AND operator = :operator AND (CAST(:keep AS uuid) IS NULL OR id <> CAST(:keep AS uuid))"
)
INSERT = text(
    "INSERT INTO delivery.alert_rule (id, workspace_id, group_id, slot, operator, threshold, "
    "recipient_list_id, created_by) VALUES (:id, core.current_workspace(), :group, :slot, :operator, "
    ":threshold, :list, core.current_user_id())"
)
UPDATE = text(
    "UPDATE delivery.alert_rule SET group_id = :group, slot = :slot, operator = :operator, "
    "threshold = :threshold, recipient_list_id = :list, state = 'inside', version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
PAUSE = text(
    "UPDATE delivery.alert_rule SET paused_at = now(), paused_by = core.current_user_id(), "
    "version = version + 1 WHERE workspace_id = core.current_workspace() AND id = :id"
)
RESUME = text(
    "UPDATE delivery.alert_rule SET paused_at = NULL, paused_by = NULL, version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
SET_STATE = text(
    "UPDATE delivery.alert_rule SET state = :state, "
    "last_fired_at = CASE WHEN :fired THEN now() ELSE last_fired_at END "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)


@dataclass(frozen=True)
class RuleFields:
    group_id: UUID
    slot: int
    operator: str
    threshold: float
    list_id: UUID


def _values(found: RuleFields) -> dict[str, object]:
    return {
        "group": found.group_id,
        "slot": found.slot,
        "operator": found.operator,
        "threshold": found.threshold,
        "list": found.list_id,
    }


async def _rows(
    session: AsyncSession, statement: TextClause, values: Mapping[str, object]
) -> list[dict[str, Any]]:
    return [dict(each) for each in (await session.execute(statement, values)).mappings().all()]


async def page(session: AsyncSession, offset: int, limit: int) -> list[dict[str, Any]]:
    return await _rows(session, PAGE, {"offset": offset, "limit": limit})


async def active(session: AsyncSession) -> list[dict[str, Any]]:
    return await _rows(session, ACTIVE, {})


async def get(session: AsyncSession, rule_id: UUID, lock: bool = False) -> dict[str, Any] | None:
    found = await _rows(session, LOCK if lock else ONE, {"id": rule_id})
    return found[0] if found else None


async def total(session: AsyncSession) -> int:
    return int(await session.scalar(TOTAL) or 0)


async def exists(session: AsyncSession, found: RuleFields, keep: UUID | None) -> bool:
    values = {"group": found.group_id, "slot": found.slot, "operator": found.operator, "keep": keep}
    return await session.scalar(EXISTS, values) is not None


async def insert(session: AsyncSession, rule_id: UUID, found: RuleFields) -> None:
    await session.execute(INSERT, {"id": rule_id, **_values(found)})


async def update(session: AsyncSession, rule_id: UUID, found: RuleFields) -> None:
    await session.execute(UPDATE, {"id": rule_id, **_values(found)})


async def pause(session: AsyncSession, rule_id: UUID) -> None:
    await session.execute(PAUSE, {"id": rule_id})


async def resume(session: AsyncSession, rule_id: UUID) -> None:
    await session.execute(RESUME, {"id": rule_id})


async def set_state(session: AsyncSession, rule_id: UUID, state: str, fired: bool) -> None:
    await session.execute(SET_STATE, {"id": rule_id, "state": state, "fired": fired})


# Alert rules' database access: rows with their list, writes, pause and resume, and the crossing state.
