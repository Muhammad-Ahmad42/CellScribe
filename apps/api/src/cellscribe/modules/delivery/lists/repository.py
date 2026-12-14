import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy import TextClause, text
from sqlalchemy.ext.asyncio import AsyncSession

LIST_COLUMNS = (
    "l.id, l.name, l.kind, l.status, l.version, l.created_by, (SELECT count(*) FROM "
    "delivery.recipient_list_member m WHERE m.workspace_id = l.workspace_id AND m.list_id = l.id) "
    "AS member_count"
)
WHERE = "FROM delivery.recipient_list l WHERE l.workspace_id = core.current_workspace()"
PAGE = text(
    f"SELECT {LIST_COLUMNS} {WHERE} AND (CAST(:purpose AS text) IS NULL OR "
    "(l.kind = 'internal' AND l.status = 'approved')) ORDER BY l.name, l.id OFFSET :offset LIMIT :limit"
)
TOTAL = text(
    f"SELECT count(*) {WHERE} AND (CAST(:purpose AS text) IS NULL OR "
    "(l.kind = 'internal' AND l.status = 'approved'))"
)
ONE = text(f"SELECT {LIST_COLUMNS} {WHERE} AND l.id = :id")
LOCK = text(
    "SELECT id, name, kind, status, version FROM delivery.recipient_list "
    "WHERE workspace_id = core.current_workspace() AND id = :id FOR UPDATE"
)
INSERT_LIST = text(
    "INSERT INTO delivery.recipient_list (id, workspace_id, name, kind, status, created_by) "
    "VALUES (:id, core.current_workspace(), :name, :kind, 'waiting_for_approval', core.current_user_id())"
)
NAME_TAKEN = text(
    "SELECT 1 FROM delivery.recipient_list WHERE workspace_id = core.current_workspace() "
    "AND lower(name) = lower(:name) AND (CAST(:keep AS uuid) IS NULL OR id <> CAST(:keep AS uuid))"
)
UPDATE_LIST = text(
    "UPDATE delivery.recipient_list SET name = :name, status = 'approved', version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
ADD_MEMBER = text(
    "INSERT INTO delivery.recipient_list_member (list_id, workspace_id, address, name) "
    "VALUES (:list, core.current_workspace(), :address, :name) ON CONFLICT DO NOTHING"
)
DROP_MEMBER = text(
    "DELETE FROM delivery.recipient_list_member WHERE workspace_id = core.current_workspace() "
    "AND list_id = :list AND address = :address"
)
ADDRESSES = text(
    "SELECT address FROM delivery.recipient_list_member WHERE workspace_id = core.current_workspace() "
    "AND list_id = :list"
)
MEMBER_PAGE = text(
    "SELECT address, name, added_at FROM delivery.recipient_list_member "
    "WHERE workspace_id = core.current_workspace() AND list_id = :list ORDER BY address "
    "OFFSET :offset LIMIT :limit"
)
CHANGE_COLUMNS = (
    "c.id, c.list_id, c.proposed_by, c.base_version, c.change, c.content_hash, c.state, c.requested_at, "
    "c.closed_at, l.name AS list_name"
)
CHANGE_FROM = (
    "FROM delivery.recipient_list_change c JOIN delivery.recipient_list l "
    "ON l.workspace_id = c.workspace_id AND l.id = c.list_id WHERE c.workspace_id = core.current_workspace()"
)
GET_CHANGE = text(f"SELECT {CHANGE_COLUMNS} {CHANGE_FROM} AND c.id = :id")
LOCK_CHANGE = text(f"SELECT {CHANGE_COLUMNS} {CHANGE_FROM} AND c.id = :id FOR UPDATE OF c")
PENDING = text(f"SELECT {CHANGE_COLUMNS} {CHANGE_FROM} AND c.list_id = :list AND c.state = 'pending'")
LAST = text(
    f"SELECT {CHANGE_COLUMNS} {CHANGE_FROM} AND c.list_id = :list AND c.state = 'applied' "
    "ORDER BY c.closed_at DESC LIMIT 1"
)
INSERT_CHANGE = text(
    "INSERT INTO delivery.recipient_list_change (id, workspace_id, list_id, proposed_by, base_version, "
    "change, content_hash) VALUES (:id, core.current_workspace(), :list, core.current_user_id(), :base, "
    "CAST(:change AS jsonb), :hash)"
)
CLOSE_CHANGE = text(
    "UPDATE delivery.recipient_list_change SET state = :state, closed_at = now() "
    "WHERE workspace_id = core.current_workspace() AND id = :id AND state = 'pending'"
)
USED_SCHEDULES = text(
    "SELECT id, name FROM delivery.schedule WHERE workspace_id = core.current_workspace() "
    "AND recipient_list_id = :list ORDER BY name, id"
)
USED_RULES = text(
    "SELECT id, group_id, slot, operator, threshold FROM delivery.alert_rule "
    "WHERE workspace_id = core.current_workspace() AND recipient_list_id = :list ORDER BY created_at, id"
)


async def rows(
    session: AsyncSession, statement: TextClause, values: Mapping[str, object]
) -> list[dict[str, Any]]:
    return [dict(each) for each in (await session.execute(statement, values)).mappings().all()]


async def one(
    session: AsyncSession, statement: TextClause, values: Mapping[str, object]
) -> dict[str, Any] | None:
    found = (await session.execute(statement, values)).mappings().first()
    return None if found is None else dict(found)


async def list_page(
    session: AsyncSession, purpose: str | None, offset: int, limit: int
) -> list[dict[str, Any]]:
    return await rows(session, PAGE, {"purpose": purpose, "offset": offset, "limit": limit})


async def list_total(session: AsyncSession, purpose: str | None) -> int:
    return int(await session.scalar(TOTAL, {"purpose": purpose}) or 0)


async def get_list(session: AsyncSession, list_id: UUID) -> dict[str, Any] | None:
    return await one(session, ONE, {"id": list_id})


async def lock_list(session: AsyncSession, list_id: UUID) -> dict[str, Any] | None:
    return await one(session, LOCK, {"id": list_id})


async def insert_list(session: AsyncSession, list_id: UUID, name: str, kind: str) -> None:
    await session.execute(INSERT_LIST, {"id": list_id, "name": name, "kind": kind})


async def name_taken(session: AsyncSession, name: str, keep: UUID | None) -> bool:
    return await session.scalar(NAME_TAKEN, {"name": name, "keep": keep}) is not None


async def apply_to_list(session: AsyncSession, list_id: UUID, name: str) -> None:
    await session.execute(UPDATE_LIST, {"id": list_id, "name": name})


async def add_members(session: AsyncSession, list_id: UUID, adds: Sequence[Mapping[str, Any]]) -> None:
    for each in adds:
        values = {"list": list_id, "address": str(each["address"]).lower(), "name": each.get("name")}
        await session.execute(ADD_MEMBER, values)


async def drop_members(session: AsyncSession, list_id: UUID, removes: Sequence[str]) -> None:
    for address in removes:
        await session.execute(DROP_MEMBER, {"list": list_id, "address": address.lower()})


async def addresses(session: AsyncSession, list_id: UUID) -> set[str]:
    return {str(each) for each in (await session.scalars(ADDRESSES, {"list": list_id})).all()}


async def member_page(session: AsyncSession, list_id: UUID, offset: int, limit: int) -> list[dict[str, Any]]:
    return await rows(session, MEMBER_PAGE, {"list": list_id, "offset": offset, "limit": limit})


async def get_change(session: AsyncSession, change_id: UUID, lock: bool = False) -> dict[str, Any] | None:
    return await one(session, LOCK_CHANGE if lock else GET_CHANGE, {"id": change_id})


async def pending_change(session: AsyncSession, list_id: UUID) -> dict[str, Any] | None:
    return await one(session, PENDING, {"list": list_id})


async def last_change(session: AsyncSession, list_id: UUID) -> dict[str, Any] | None:
    return await one(session, LAST, {"list": list_id})


@dataclass(frozen=True)
class NewChange:
    id: UUID
    list_id: UUID
    base: int
    change: Mapping[str, Any]
    digest: str


async def insert_change(session: AsyncSession, new: NewChange) -> None:
    values = {
        "id": new.id,
        "list": new.list_id,
        "base": new.base,
        "change": json.dumps(new.change),
        "hash": new.digest,
    }
    await session.execute(INSERT_CHANGE, values)


async def close_change(session: AsyncSession, change_id: UUID, state: str) -> bool:
    found = await session.execute(CLOSE_CHANGE, {"id": change_id, "state": state})
    return getattr(found, "rowcount", 0) == 1


async def used_schedules(session: AsyncSession, list_id: UUID) -> list[dict[str, Any]]:
    return await rows(session, USED_SCHEDULES, {"list": list_id})


async def used_rules(session: AsyncSession, list_id: UUID) -> list[dict[str, Any]]:
    return await rows(session, USED_RULES, {"list": list_id})


# Recipient lists' database access: lists, members, the one waiting change, and what uses a list.
