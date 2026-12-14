from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import DateTime, Integer, Text

from cellscribe.core.zones import day_start, zone_on

DAY_VALUES = text(
    "SELECT cell_id, val, num, den, flags, why FROM kpi.cell_day "
    "WHERE workspace_id = core.current_workspace() AND period_start = :start "
    "AND (CAST(:cells AS integer[]) IS NULL OR cell_id = ANY(CAST(:cells AS integer[]))) ORDER BY cell_id"
).bindparams(bindparam("start", type_=DateTime(timezone=True)), bindparam("cells", type_=ARRAY(Integer())))
CELL_NAMES = text(
    "SELECT c.id, c.name, c.rat, c.band, c.sector, c.site_id, s.code AS site_code FROM net.cell c "
    "LEFT JOIN net.site s ON s.workspace_id = c.workspace_id AND s.id = c.site_id "
    "WHERE c.workspace_id = core.current_workspace() AND c.id = ANY(:cells)"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))
BY_NAME = text(
    "SELECT name, id FROM net.cell WHERE workspace_id = core.current_workspace() AND name = ANY(:names)"
).bindparams(bindparam("names", type_=ARRAY(Text())))
GROUP = text(
    "SELECT g.name, COALESCE(array_agg(m.cell_id ORDER BY m.cell_id) FILTER (WHERE m.cell_id IS NOT NULL), "
    "ARRAY[]::integer[]) AS cells FROM net.cell_group g LEFT JOIN net.group_member m "
    "ON m.workspace_id = g.workspace_id AND m.group_id = g.id "
    "WHERE g.workspace_id = core.current_workspace() AND g.id = :id GROUP BY g.name"
)


@dataclass(frozen=True)
class SlotValue:
    val: float | None
    num: float | None
    den: float | None


@dataclass(frozen=True)
class CellValues:
    cell_id: int
    flags: int
    slots: dict[int, SlotValue]


@dataclass(frozen=True)
class CellName:
    id: int
    name: str
    rat: str
    band: str | None
    sector: int | None
    site_id: UUID | None
    site_code: str | None


@dataclass(frozen=True)
class CellsByName:
    found: dict[str, int]
    unknown: tuple[str, ...]


@dataclass(frozen=True)
class GroupCells:
    name: str
    cells: tuple[int, ...]


def _at(items: Sequence[float | None] | None, slot: int) -> float | None:
    return items[slot - 1] if items is not None and slot <= len(items) else None


async def day_values(
    session: AsyncSession, day: date, slots: Sequence[int], cells: Sequence[int] | None = None
) -> list[CellValues]:
    start = day_start(day, await zone_on(session, day))
    rows = (
        await session.execute(DAY_VALUES, {"start": start, "cells": None if cells is None else list(cells)})
    ).all()
    return [
        CellValues(
            int(row.cell_id),
            int(row.flags),
            {slot: SlotValue(_at(row.val, slot), _at(row.num, slot), _at(row.den, slot)) for slot in slots},
        )
        for row in rows
    ]


async def cell_names(session: AsyncSession, cells: Sequence[int]) -> dict[int, CellName]:
    rows = (await session.execute(CELL_NAMES, {"cells": list(cells)})).all()
    return {
        int(r.id): CellName(int(r.id), r.name, r.rat, r.band, r.sector, r.site_id, r.site_code) for r in rows
    }


async def cells_by_name(session: AsyncSession, names: Sequence[str]) -> CellsByName:
    rows = (await session.execute(BY_NAME, {"names": list(names)})).all()
    found = {str(row.name): int(row.id) for row in rows}
    return CellsByName(found, tuple(name for name in names if name not in found))


async def group_cells(session: AsyncSession, group_id: UUID) -> GroupCells | None:
    row = (await session.execute(GROUP, {"id": group_id})).first()
    return None if row is None else GroupCells(row.name, tuple(int(each) for each in row.cells))


# Reads for the analysis batch: a day's values by cell and slot, cell names, cells by name, a group's cells.
