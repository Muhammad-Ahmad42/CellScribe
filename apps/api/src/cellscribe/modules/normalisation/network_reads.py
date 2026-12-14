from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import Row, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer, Text

CELL = text(
    "SELECT c.id, c.name, c.rat, c.band, c.sector, c.pci, c.azimuth_deg, c.first_seen, c.last_seen, "
    "c.site_id, s.code AS site_code, s.lat, s.lon, COALESCE((to_jsonb(c) ->> 'version')::integer, 1) "
    "AS version FROM net.cell c LEFT JOIN net.site s ON s.workspace_id = c.workspace_id AND s.id = c.site_id "
    "WHERE c.workspace_id = core.current_workspace() AND c.id = :id"
)
GROUPS_OF = text(
    "SELECT g.id, g.name, g.kind FROM net.cell_group g JOIN net.group_member m "
    "ON m.workspace_id = g.workspace_id AND m.group_id = g.id "
    "WHERE g.workspace_id = core.current_workspace() AND m.cell_id = ANY(:cells) "
    "GROUP BY g.id, g.name, g.kind ORDER BY CASE g.kind WHEN 'region' THEN 0 WHEN 'cluster' THEN 1 "
    "WHEN 'vendor' THEN 2 ELSE 3 END, count(*) DESC, g.name LIMIT 10"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))
GROUP = text(
    "SELECT id, name, kind FROM net.cell_group WHERE workspace_id = core.current_workspace() AND id = :id"
)
MATCHING = text(
    "SELECT id FROM net.cell WHERE workspace_id = core.current_workspace() "
    "AND (CAST(:part AS text) IS NULL OR position(lower(CAST(:part AS text)) IN lower(name)) > 0) "
    "AND (CAST(:bands AS text[]) IS NULL OR band = ANY(CAST(:bands AS text[]))) ORDER BY id"
).bindparams(bindparam("bands", type_=ARRAY(Text())))
BANDS = text(
    "SELECT DISTINCT band FROM net.cell WHERE workspace_id = core.current_workspace() AND band IS NOT NULL"
)
NEIGHBOURS = text(
    "SELECT n.neighbour_cell_id AS id, c.name, s.code AS site_code, n.handover_attempts, "
    "n.handover_success FROM net.neighbour n JOIN net.cell c ON c.workspace_id = n.workspace_id "
    "AND c.id = n.neighbour_cell_id LEFT JOIN net.site s ON s.workspace_id = c.workspace_id "
    "AND s.id = c.site_id WHERE n.workspace_id = core.current_workspace() AND n.cell_id = :id "
    "ORDER BY c.name LIMIT 256"
)
CHANGES = text(
    "SELECT id, changed_at, kind, parameter, old_value, new_value, source FROM net.config_change "
    "WHERE workspace_id = core.current_workspace() AND cell_id = :id AND changed_at >= :start "
    "AND changed_at < :end ORDER BY changed_at DESC LIMIT 500"
)
ALARMS = text(
    "SELECT id, code, severity, raised_at, cleared_at, description FROM net.alarm "
    "WHERE workspace_id = core.current_workspace() AND cell_id = :id AND raised_at >= :start "
    "AND raised_at < :end ORDER BY raised_at DESC LIMIT 500"
)
EventKind = Literal["parameter_change", "hardware_change", "software_upgrade", "alarm"]
KIND_OF: dict[str, EventKind] = {
    "parameter": "parameter_change",
    "hardware": "hardware_change",
    "software": "software_upgrade",
}


@dataclass(frozen=True)
class SiteInfo:
    id: UUID
    code: str
    lat: float | None
    lon: float | None


@dataclass(frozen=True)
class GroupInfo:
    id: UUID
    name: str
    kind: Literal["region", "cluster", "vendor", "custom"]


@dataclass(frozen=True)
class CellFull:
    id: int
    name: str
    rat: Literal["NR", "LTE", "UMTS", "GSM"]
    band: str | None
    sector: int | None
    pci: int | None
    azimuth_deg: int | None
    first_seen: date
    last_seen: date
    site: SiteInfo | None
    version: int


@dataclass(frozen=True)
class NeighbourRow:
    id: int
    name: str
    site_code: str | None
    attempts: int
    success: float | None


@dataclass(frozen=True)
class EventRow:
    id: str
    at: datetime
    kind: EventKind
    title: str
    detail: str | None
    source: str
    cleared_at: datetime | None


async def cell_full(session: AsyncSession, cell_id: int) -> CellFull | None:
    row = (await session.execute(CELL, {"id": cell_id})).first()
    if row is None:
        return None
    site = None if row.site_id is None else SiteInfo(row.site_id, row.site_code, row.lat, row.lon)
    return CellFull(
        row.id,
        row.name,
        row.rat,
        row.band,
        row.sector,
        row.pci,
        row.azimuth_deg,
        row.first_seen,
        row.last_seen,
        site,
        int(row.version),
    )


async def groups_of(session: AsyncSession, cells: Sequence[int]) -> list[GroupInfo]:
    rows = (await session.execute(GROUPS_OF, {"cells": list(cells)})).all()
    return [GroupInfo(row.id, row.name, row.kind) for row in rows]


async def group_info(session: AsyncSession, group_id: UUID) -> GroupInfo | None:
    row = (await session.execute(GROUP, {"id": group_id})).first()
    return None if row is None else GroupInfo(row.id, row.name, row.kind)


async def cells_matching(session: AsyncSession, part: str | None, bands: Sequence[str] | None) -> list[int]:
    values = {"part": part, "bands": list(bands) if bands else None}
    return [int(each) for each in await session.scalars(MATCHING, values)]


async def known_bands(session: AsyncSession) -> set[str]:
    return {str(each) for each in await session.scalars(BANDS)}


async def neighbours(session: AsyncSession, cell_id: int) -> list[NeighbourRow]:
    rows = (await session.execute(NEIGHBOURS, {"id": cell_id})).all()
    return [
        NeighbourRow(int(r.id), r.name, r.site_code, int(r.handover_attempts), r.handover_success)
        for r in rows
    ]


def _change(row: Row[tuple[object, ...]]) -> EventRow:
    kind = KIND_OF[row.kind]
    title = f"{row.parameter} changed" if row.parameter else kind.replace("_", " ").capitalize()
    detail = f"{row.old_value} to {row.new_value}" if row.old_value and row.new_value else None
    source = "OSS configuration log" if row.source == "oss" else "Entered by hand"
    return EventRow(f"change-{row.id}", row.changed_at, kind, title, detail, source, None)


def _alarm(row: Row[tuple[object, ...]]) -> EventRow:
    detail = row.description or f"{str(row.severity).capitalize()} alarm"
    return EventRow(
        f"alarm-{row.id}", row.raised_at, "alarm", row.code, detail, "OSS alarm feed", row.cleared_at
    )


async def cell_events(
    session: AsyncSession, cell_id: int, start: datetime, end: datetime, *, alarms: bool
) -> list[EventRow]:
    values = {"id": cell_id, "start": start, "end": end}
    found = [_change(row) for row in (await session.execute(CHANGES, values)).all()]
    if alarms:
        found += [_alarm(row) for row in (await session.execute(ALARMS, values)).all()]
    return found


# Network reads for the engineer views: a cell with its site, its groups, neighbours, changes and alarms.
