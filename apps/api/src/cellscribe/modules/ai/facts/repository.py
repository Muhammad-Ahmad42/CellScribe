import json
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.ai.facts.canonical import SCHEMA_VERSION

INSERT_PACKET = text(
    "INSERT INTO ai.facts_packet (id, workspace_id, owner_kind, issue_id, report_id, owner_id, facts, hash, "
    "schema_version) VALUES (:id, core.current_workspace(), :kind, :issue, :report, :owner, :facts, :hash, "
    ":version)"
).bindparams(bindparam("facts", type_=JSONB()))
INSERT_FACT = text(
    "INSERT INTO ai.fact (id, workspace_id, packet_id, key, kind) "
    "VALUES (:id, core.current_workspace(), :packet, :key, :kind)"
)
SAME = text(
    "SELECT id FROM ai.facts_packet WHERE workspace_id = core.current_workspace() AND owner_kind = :kind "
    "AND COALESCE(issue_id, report_id, owner_id) = :owner AND hash = :hash AND removed_at IS NULL "
    "ORDER BY created_at LIMIT 1"
)
FACT_IDS = text(
    "SELECT key, id FROM ai.fact WHERE workspace_id = core.current_workspace() AND packet_id = :packet"
)
PACKET = text(
    "SELECT id, owner_kind, facts, hash, created_at, removed_at FROM ai.facts_packet "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
BY_FACT = text(
    "SELECT f.key, p.id, p.owner_kind, p.facts, p.hash, p.created_at, p.removed_at FROM ai.fact f "
    "JOIN ai.facts_packet p ON p.workspace_id = f.workspace_id AND p.id = f.packet_id "
    "WHERE f.workspace_id = core.current_workspace() AND f.id = :id"
)


@dataclass(frozen=True)
class PacketRow:
    id: UUID
    owner_kind: str
    facts: object
    hash: str
    created_at: datetime
    removed_at: datetime | None
    key: str | None = None


async def insert_packet(session: AsyncSession, kind: str, owner: UUID, body: str, digest: str) -> UUID:
    found = uuid7()
    values = {
        "id": found,
        "kind": kind,
        "issue": owner if kind == "issue" else None,
        "report": owner if kind == "report" else None,
        "owner": owner if kind in ("reply", "answer") else None,
        "facts": json.loads(body),
        "hash": digest,
        "version": SCHEMA_VERSION,
    }
    await session.execute(INSERT_PACKET, values)
    return found


async def same_packet(session: AsyncSession, kind: str, owner: UUID, digest: str) -> UUID | None:
    found = await session.scalar(SAME, {"kind": kind, "owner": owner, "hash": digest})
    return found if isinstance(found, UUID) else None


async def insert_fact(session: AsyncSession, fact_id: str, packet: UUID, key: str, kind: str) -> None:
    await session.execute(INSERT_FACT, {"id": fact_id, "packet": packet, "key": key, "kind": kind})


async def fact_ids(session: AsyncSession, packet: UUID) -> dict[str, str]:
    rows = (await session.execute(FACT_IDS, {"packet": packet})).all()
    return {str(row.key): str(row.id) for row in rows}


async def packet_row(session: AsyncSession, packet_id: UUID) -> PacketRow | None:
    row = (await session.execute(PACKET, {"id": packet_id})).first()
    return None if row is None else PacketRow(**row._asdict())


async def packet_of_fact(session: AsyncSession, fact_id: str) -> PacketRow | None:
    row = (await session.execute(BY_FACT, {"id": fact_id})).first()
    return None if row is None else PacketRow(**row._asdict())


# Packet and fact SQL: insert once (no update), the same-hash lookup, and the packet behind a fact ID.
