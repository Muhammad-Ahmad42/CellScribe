from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.ai.facts import repository
from cellscribe.modules.ai.facts.canonical import packet_from_json
from cellscribe.modules.normalisation import service as normalisation

OWNER_CAPABILITY = {
    "issue": Capability.ISSUES_READ,
    "report": Capability.REPORTS_READ,
    "answer": Capability.QUESTIONS_ASK,
}


@dataclass(frozen=True)
class PacketInfo:
    id: UUID
    hash: str
    created_at: datetime


@dataclass(frozen=True)
class Resolved:
    id: str
    kind: str
    value: float | None
    unit: str | None
    slot: int
    cells: tuple[int, ...]
    day: date
    loads: tuple[UUID, ...]
    capability: Capability
    packet: PacketInfo | None
    removed_at: datetime | None


def parse_scope(scope: str) -> tuple[tuple[int, ...], int] | None:
    head, _, tail = scope.partition("/slot:")
    names, _, listed = head.partition(":")
    if names != "cells" or not tail.isdigit():
        return None
    parts = listed.split(",")
    return (tuple(int(p) for p in parts), int(tail)) if all(p.isdigit() for p in parts) else None


async def _from_packet(session: AsyncSession, fact_id: str) -> Resolved | None:
    row = await repository.packet_of_fact(session, fact_id)
    capability = None if row is None else OWNER_CAPABILITY.get(row.owner_kind)
    if row is None or capability is None:
        return None
    fact = packet_from_json(row.facts, row.hash).fact(row.key or "")
    where = None if fact is None else parse_scope(fact.scope)
    if fact is None or where is None:
        return None
    loads = tuple(UUID(each) for each in fact.loads)
    info = PacketInfo(row.id, row.hash, row.created_at)
    return Resolved(
        fact_id,
        fact.kind,
        float(fact.value),
        fact.unit or None,
        where[1],
        where[0],
        date.fromisoformat(fact.period),
        loads,
        capability,
        info,
        row.removed_at,
    )


async def _from_key(session: AsyncSession, fact_id: str) -> Resolved | None:
    key = normalisation.read_fact_id(fact_id)
    if key is None:
        return None
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
    if key.slot not in kpis or key.cell_id not in await normalisation.cell_names(session, [key.cell_id]):
        return None
    value = await _value(session, key, kpis[key.slot].slot)
    found = await normalisation.fact_sources(session, key.day, [key.cell_id], [key.slot])
    source = found.get((key.cell_id, key.slot))
    loads = () if source is None else (source.load_id,)
    return Resolved(
        fact_id,
        key.kind,
        value,
        kpis[key.slot].unit,
        key.slot,
        (key.cell_id,),
        key.day,
        loads,
        Capability.ISSUES_READ,
        None,
        None,
    )


async def _value(session: AsyncSession, key: normalisation.FactKey, slot: int) -> float | None:
    if key.kind == "baseline":
        base = await normalisation.baselines_for_day(session, key.day, [slot], [key.cell_id])
        found = base.get((key.cell_id, slot))
        return None if found is None else found.median
    values = await normalisation.day_values(session, key.day, [slot], [key.cell_id])
    taken = values[0].slots.get(slot) if values else None
    return None if taken is None else taken.val


async def resolve_fact(session: AsyncSession, fact_id: str) -> Resolved | None:
    return await _from_key(session, fact_id) or await _from_packet(session, fact_id)


# Resolves a fact ID to what it is: an evidence ID of normalisation first, then a packet fact of ai.fact.
