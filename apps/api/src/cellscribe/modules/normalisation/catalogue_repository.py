from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

SETTINGS = text(
    "SELECT d.slot, d.code, d.name, d.unit, d.better, d.agg, d.weight_slot, d.version, "
    "CAST(CAST(d.target AS text) AS double precision) AS target, "
    "CAST(CAST(d.alarm_at AS text) AS double precision) AS alarm_at, "
    "COALESCE(c.has_counters, false) AS has_counters "
    "FROM kpi.definition d LEFT JOIN (WITH latest AS (SELECT DISTINCT ON (m.source_id) m.source_id, "
    "m.columns FROM kpi.column_map m WHERE m.workspace_id = core.current_workspace() "
    "ORDER BY m.source_id, m.version DESC), per AS (SELECT l.source_id, (e ->> 'slot')::int AS slot, "
    "bool_or(e ->> 'kind' = 'kpi_numerator') AS num, bool_or(e ->> 'kind' = 'kpi_denominator') AS den "
    "FROM latest l, jsonb_array_elements(l.columns) e WHERE e ->> 'slot' IS NOT NULL "
    "GROUP BY l.source_id, (e ->> 'slot')::int) SELECT slot, bool_and(num AND den) AS has_counters "
    "FROM per GROUP BY slot) c ON c.slot = d.slot "
    "WHERE d.workspace_id = core.current_workspace() AND (d.retired_at IS NULL OR CAST(:retired AS boolean)) "
    "AND (CAST(:after AS integer) IS NULL OR d.slot > CAST(:after AS integer)) "
    "AND (CAST(:one AS integer) IS NULL OR d.slot = CAST(:one AS integer)) ORDER BY d.slot LIMIT :limit"
)
LOCK = text(
    "SELECT slot FROM kpi.definition WHERE workspace_id = core.current_workspace() AND slot = :slot "
    "AND retired_at IS NULL FOR UPDATE"
)
SLOTS = text(
    "SELECT slot FROM kpi.definition WHERE workspace_id = core.current_workspace() AND retired_at IS NULL"
)
CHANGE = text(
    "UPDATE kpi.definition SET target = :target, alarm_at = :alarm_at, better = :better, agg = :agg, "
    "weight_slot = :weight_slot, version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND slot = :slot"
)
GROUPS = text(
    "SELECT g.id, g.kind, g.name, (SELECT count(*) FROM net.group_member m "
    "WHERE m.workspace_id = g.workspace_id AND m.group_id = g.id) AS cell_count, "
    "CASE g.kind WHEN 'region' THEN 0 WHEN 'cluster' THEN 1 WHEN 'vendor' THEN 2 ELSE 3 END AS rank "
    "FROM net.cell_group g WHERE g.workspace_id = core.current_workspace() "
    "AND (CAST(:rank AS integer) IS NULL OR (CASE g.kind WHEN 'region' THEN 0 WHEN 'cluster' THEN 1 "
    "WHEN 'vendor' THEN 2 ELSE 3 END, g.name, g.id) > (CAST(:rank AS integer), CAST(:name AS text), "
    "CAST(:id AS uuid))) ORDER BY rank, g.name, g.id LIMIT :limit"
)


@dataclass(frozen=True)
class DefinitionRow:
    slot: int
    code: str
    name: str
    unit: str
    better: str
    agg: str
    weight_slot: int | None
    version: int
    target: float | None
    alarm_at: float | None
    has_counters: bool


def _definition(row: RowMapping) -> DefinitionRow:
    return DefinitionRow(**dict(row))


async def read_settings(
    session: AsyncSession,
    after: int | None,
    limit: int | None,
    slot: int | None = None,
    retired: bool = False,
) -> list[DefinitionRow]:
    values = {"after": after, "one": slot, "limit": limit, "retired": retired}
    return [_definition(row) for row in (await session.execute(SETTINGS, values)).mappings()]


async def lock_definition(session: AsyncSession, slot: int) -> bool:
    return (await session.execute(LOCK, {"slot": slot})).first() is not None


async def live_slots(session: AsyncSession) -> frozenset[int]:
    return frozenset(int(slot) for slot in await session.scalars(SLOTS))


async def change_definition(session: AsyncSession, slot: int, new: DefinitionRow) -> None:
    values = {
        "slot": slot,
        "target": new.target,
        "alarm_at": new.alarm_at,
        "better": new.better,
        "agg": new.agg,
        "weight_slot": new.weight_slot,
    }
    await session.execute(CHANGE, values)


@dataclass(frozen=True)
class GroupRow:
    id: UUID
    kind: str
    name: str
    cell_count: int
    rank: int


async def read_groups(
    session: AsyncSession, after: tuple[int, str, UUID] | None, limit: int
) -> list[GroupRow]:
    values = {
        "rank": None if after is None else after[0],
        "name": None if after is None else after[1],
        "id": None if after is None else after[2],
        "limit": limit,
    }
    return [GroupRow(**dict(row)) for row in (await session.execute(GROUPS, values)).mappings()]


# The catalogue's reads and the one KPI update: definitions with their counter state, and the groups.
