import secrets
from dataclasses import dataclass
from typing import Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.ai.facts import repository
from cellscribe.modules.ai.facts.canonical import (
    canonical_json,
    packet_from_json,
    packet_hash,
)
from cellscribe.modules.ai.types import Packet

OwnerKind = Literal["issue", "report", "reply", "answer"]


@dataclass(frozen=True)
class StoredPacket:
    id: UUID
    hash: str
    fact_ids: dict[str, str]


def new_fact_id(kind: str) -> str:
    return f"{kind}.{secrets.token_urlsafe(9)}"


async def store_packet(
    session: AsyncSession, owner_kind: OwnerKind, owner_id: UUID, packet: Packet
) -> StoredPacket:
    digest = packet_hash(packet)
    same = await repository.same_packet(session, owner_kind, owner_id, digest)
    if same is not None:
        return StoredPacket(same, digest, await repository.fact_ids(session, same))
    body = canonical_json(packet)
    stored = await repository.insert_packet(session, owner_kind, owner_id, body, digest)
    ids = {fact.key: new_fact_id(fact.kind) for fact in packet.facts}
    for fact in packet.facts:
        await repository.insert_fact(session, ids[fact.key], stored, fact.key, fact.kind)
    return StoredPacket(stored, digest, ids)


async def read_packet(session: AsyncSession, packet_id: UUID) -> Packet | None:
    row = await repository.packet_row(session, packet_id)
    return None if row is None else packet_from_json(row.facts, row.hash)


# store_packet writes a packet once with opaque fact IDs, reusing it on a retry; read_packet loads it.
