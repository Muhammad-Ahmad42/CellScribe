import json
from collections.abc import Mapping, Sequence
from typing import Any, cast
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.normalisation.mapping import KpiInfo
from cellscribe.modules.normalisation.packs import Pack, header_key, match_pack
from cellscribe.modules.normalisation.staging import ColumnAssignment, ColumnMap, TargetKind

LOCK_SOURCE = text(
    "SELECT id FROM intake.source WHERE id = :source AND workspace_id = core.current_workspace() FOR UPDATE"
)
LATEST = text(
    "SELECT version, vendor_pack, columns FROM kpi.column_map "
    "WHERE workspace_id = core.current_workspace() AND source_id = :source ORDER BY version DESC LIMIT 1"
)
INSERT = text(
    "INSERT INTO kpi.column_map (id, workspace_id, source_id, version, vendor_pack, columns, saved_by) "
    "VALUES (:id, core.current_workspace(), :source, :version, :pack, CAST(:columns AS jsonb), :saved_by)"
)
LOCK_CATALOGUE = text(
    "SELECT pg_advisory_xact_lock(hashtextextended('kpi.definition:' || core.current_workspace()::text, 0))"
)
DEFINITIONS = text(
    "SELECT slot, code FROM kpi.definition WHERE workspace_id = core.current_workspace() ORDER BY slot"
)
NEXT_SLOT = text(
    "SELECT COALESCE(max(slot), 0) + 1 FROM kpi.definition WHERE workspace_id = core.current_workspace()"
)
ADD_DEFINITION = text(
    "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg) "
    "VALUES (core.current_workspace(), :slot, :code, :name, :unit, :better, :agg)"
)
KPI_INFOS = text(
    "SELECT slot, name, agg, weight_slot FROM kpi.definition "
    "WHERE workspace_id = core.current_workspace() ORDER BY slot"
)


class MapSourceMissingError(LookupError):
    pass


def _built(row: RowMapping) -> ColumnMap:
    raw = row["columns"]
    items: list[dict[str, Any]] = (
        json.loads(raw) if isinstance(raw, str) else cast("list[dict[str, Any]]", raw)
    )
    columns = tuple(ColumnAssignment(str(each["header"]), each["kind"], each["slot"]) for each in items)
    pack = row["vendor_pack"]
    return ColumnMap(int(str(row["version"])), None if pack is None else str(pack), columns)


def _encoded(columns: Sequence[ColumnAssignment]) -> str:
    return json.dumps([{"header": c.header, "kind": c.kind, "slot": c.slot} for c in columns])


async def _lock_source(session: AsyncSession, source_id: UUID) -> None:
    if (await session.execute(LOCK_SOURCE, {"source": source_id})).first() is None:
        raise MapSourceMissingError(str(source_id))


async def current_map(session: AsyncSession, source_id: UUID) -> ColumnMap | None:
    row = (await session.execute(LATEST, {"source": source_id})).mappings().first()
    return None if row is None else _built(row)


def _row(
    source_id: UUID,
    version: int,
    pack: str | None,
    columns: Sequence[ColumnAssignment],
    saved_by: UUID | None,
) -> dict[str, object]:
    return {
        "id": uuid7(),
        "source": source_id,
        "version": version,
        "pack": pack,
        "columns": _encoded(columns),
        "saved_by": saved_by,
    }


async def save_map(
    session: AsyncSession, source_id: UUID, assignments: Sequence[ColumnAssignment], saved_by: UUID | None
) -> ColumnMap:
    await _lock_source(session, source_id)
    previous = await current_map(session, source_id)
    version = previous.version + 1 if previous else 1
    pack = previous.vendor_pack if previous else None
    await session.execute(INSERT, _row(source_id, version, pack, assignments, saved_by))
    return ColumnMap(version, pack, tuple(assignments))


async def kpi_infos(session: AsyncSession) -> dict[int, KpiInfo]:
    rows = (await session.execute(KPI_INFOS)).mappings().all()
    return {int(r["slot"]): KpiInfo(str(r["name"]), str(r["agg"]), r["weight_slot"]) for r in rows}


async def _slots_for(session: AsyncSession, pack: Pack, present: set[str]) -> dict[str, int]:
    await session.execute(LOCK_CATALOGUE)
    slots = {str(r["code"]): int(r["slot"]) for r in (await session.execute(DEFINITIONS)).mappings()}
    for kpi in pack.kpis:
        if kpi.code in slots or kpi.code not in present:
            continue
        slot = int((await session.execute(NEXT_SLOT)).scalar_one())
        await session.execute(
            ADD_DEFINITION,
            {
                "slot": slot,
                "code": kpi.code,
                "name": kpi.name,
                "unit": kpi.unit,
                "better": kpi.better,
                "agg": kpi.agg,
            },
        )
        slots[kpi.code] = slot
    return slots


def _assignments(
    pack: Pack, headers: Sequence[str], slots: Mapping[str, int]
) -> tuple[ColumnAssignment, ...]:
    spelled = {header_key(header): header.strip() for header in reversed(headers)}
    kinds: dict[str, TargetKind] = {}
    found = []
    for column in pack.present(headers):
        key = header_key(column.header)
        if key in kinds:
            continue
        kinds[key] = column.kind
        slot = slots[column.kpi] if column.kpi else None
        found.append(ColumnAssignment(spelled[key], column.kind, slot))
    return tuple(found)


async def first_map(session: AsyncSession, source_id: UUID, headers: Sequence[str]) -> ColumnMap | None:
    await _lock_source(session, source_id)
    existing = await current_map(session, source_id)
    if existing is not None:
        return existing
    pack = match_pack(headers)
    if pack is None:
        return None
    columns = pack.present(headers)
    slots = await _slots_for(session, pack, {c.kpi for c in columns if c.kpi})
    assigned = _assignments(pack, headers, slots)
    await session.execute(INSERT, _row(source_id, 1, pack.code, assigned, None))
    return ColumnMap(1, pack.code, assigned)


# Column maps and the catalogue: the current map, a new version, and a pack's first map with its KPI slots.
