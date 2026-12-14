from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer, Text

BANDS = text(
    "SELECT band FROM net.cell WHERE workspace_id = core.current_workspace() AND band IS NOT NULL "
    "GROUP BY band ORDER BY min(CASE rat WHEN 'NR' THEN 1 WHEN 'LTE' THEN 2 WHEN 'UMTS' THEN 3 ELSE 4 END), "
    "band"
)
GROUPS = text(
    "SELECT g.id, g.name, g.kind, COALESCE(array_agg(m.cell_id ORDER BY m.cell_id) "
    "FILTER (WHERE m.cell_id IS NOT NULL), ARRAY[]::integer[]) AS cells FROM net.cell_group g "
    "LEFT JOIN net.group_member m ON m.workspace_id = g.workspace_id AND m.group_id = g.id "
    "WHERE g.workspace_id = core.current_workspace() AND (CAST(:id AS uuid) IS NULL OR g.id = :id) "
    "GROUP BY g.id ORDER BY g.name, g.id"
)
CELLS = text(
    "SELECT c.id, c.name, c.band, c.azimuth_deg, c.site_id, s.code AS site_code, s.lat, s.lon "
    "FROM net.cell c LEFT JOIN net.site s ON s.workspace_id = c.workspace_id AND s.id = c.site_id "
    "WHERE c.workspace_id = core.current_workspace() "
    "AND (CAST(:cells AS integer[]) IS NULL OR c.id = ANY(CAST(:cells AS integer[]))) "
    "AND (CAST(:bands AS text[]) IS NULL OR c.band = ANY(CAST(:bands AS text[]))) ORDER BY c.id"
).bindparams(bindparam("cells", type_=ARRAY(Integer())), bindparam("bands", type_=ARRAY(Text())))
GROUPS_OF = text(
    "SELECT m.cell_id, g.id, g.name, g.kind FROM net.group_member m JOIN net.cell_group g "
    "ON g.workspace_id = m.workspace_id AND g.id = m.group_id "
    "WHERE m.workspace_id = core.current_workspace() AND m.cell_id = ANY(:cells) ORDER BY g.name, g.id"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))


@dataclass(frozen=True)
class GroupRow:
    id: UUID
    name: str
    kind: str
    cells: tuple[int, ...]


@dataclass(frozen=True)
class CellRow:
    id: int
    name: str
    band: str | None
    azimuth_deg: int | None
    site_id: UUID | None
    site_code: str | None
    lat: float | None
    lon: float | None


@dataclass(frozen=True)
class GroupLink:
    cell_id: int
    id: UUID
    name: str
    kind: str


async def bands(session: AsyncSession) -> list[str]:
    return [str(each) for each in await session.scalars(BANDS)]


async def groups(session: AsyncSession, group_id: UUID | None = None) -> list[GroupRow]:
    rows = (await session.execute(GROUPS, {"id": group_id})).all()
    return [GroupRow(r.id, r.name, r.kind, tuple(int(c) for c in r.cells)) for r in rows]


async def cells(
    session: AsyncSession, within: Sequence[int] | None, bands_in: Sequence[str] | None
) -> list[CellRow]:
    given = {
        "cells": None if within is None else list(within),
        "bands": None if not bands_in else list(bands_in),
    }
    rows = (await session.execute(CELLS, given)).all()
    return [
        CellRow(int(r.id), r.name, r.band, r.azimuth_deg, r.site_id, r.site_code, r.lat, r.lon) for r in rows
    ]


async def groups_of(session: AsyncSession, cell_ids: Sequence[int]) -> list[GroupLink]:
    rows = (await session.execute(GROUPS_OF, {"cells": list(cell_ids)})).all()
    return [GroupLink(int(r.cell_id), r.id, r.name, r.kind) for r in rows]


# Reads of the net schema: bands, groups with their cells, cells with their sites, a cell's groups.
