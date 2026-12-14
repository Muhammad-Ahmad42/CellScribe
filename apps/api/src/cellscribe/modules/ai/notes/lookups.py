from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Text, Uuid

FACT_IDS = text(
    "SELECT key, id FROM ai.fact WHERE workspace_id = core.current_workspace() AND packet_id = :packet"
)
CURRENT_ACTIONS = text(
    "SELECT DISTINCT ON (id) id, version, cause_code, title, owner, reference FROM ai.action "
    "WHERE workspace_id = core.current_workspace() AND cause_code = ANY(:codes) AND retired_at IS NULL "
    "ORDER BY id, version DESC"
).bindparams(bindparam("codes", type_=ARRAY(Text())))
ACTIONS_BY_ID = text(
    "SELECT DISTINCT ON (id) id, version, title, owner, reference, cause_code FROM ai.action "
    "WHERE workspace_id = core.current_workspace() AND id = ANY(:ids) AND retired_at IS NULL "
    "ORDER BY id, version DESC"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))


@dataclass(frozen=True)
class ActionRow:
    id: UUID
    version: int
    title: str
    owner: str | None
    reference: str | None
    cause_code: str


async def fact_ids(session: AsyncSession, packet_id: UUID) -> dict[str, str]:
    rows = (await session.execute(FACT_IDS, {"packet": packet_id})).all()
    return {str(row.key): str(row.id) for row in rows}


def _rows(found: Sequence[Any]) -> list[ActionRow]:
    return [ActionRow(r.id, r.version, r.title, r.owner, r.reference, r.cause_code) for r in found]


async def current_actions(session: AsyncSession, cause_codes: Sequence[str]) -> list[ActionRow]:
    if not cause_codes:
        return []
    found = (await session.execute(CURRENT_ACTIONS, {"codes": list(cause_codes)})).all()
    return _rows(found)


async def actions_by_id(session: AsyncSession, ids: Sequence[UUID]) -> list[ActionRow]:
    if not ids:
        return []
    return _rows((await session.execute(ACTIONS_BY_ID, {"ids": list(ids)})).all())


# The notes' reads of their neighbours in ai: a packet's fact IDs and the current library actions.
