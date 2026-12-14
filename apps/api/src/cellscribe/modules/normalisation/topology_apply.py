from collections.abc import Iterator, Sequence
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.normalisation.topology_parse import CellRow, Parsed
from cellscribe.modules.normalisation.topology_repository import Counts

BATCH = 2000
LOCK = text(
    "SELECT pg_advisory_xact_lock(hashtextextended('net.topology:' || core.current_workspace()::text, 0))"
)
SITES = text(
    "INSERT INTO net.site (id, workspace_id, code, lat, lon) "
    "SELECT u.id, core.current_workspace(), u.code, u.lat, u.lon FROM unnest(CAST(:ids AS uuid[]), "
    "CAST(:codes AS text[]), CAST(:lats AS double precision[]), CAST(:lons AS double precision[])) "
    "AS u(id, code, lat, lon) ON CONFLICT (workspace_id, code) DO UPDATE SET lat = EXCLUDED.lat, "
    "lon = EXCLUDED.lon RETURNING id, code, (xmax = 0) AS inserted"
)
CELLS = text(
    "INSERT INTO net.cell "
    "(workspace_id, site_id, name, rat, band, sector, azimuth_deg, first_seen, last_seen) "
    "SELECT core.current_workspace(), u.site, u.name, u.rat, u.band, u.sector, u.azimuth, "
    "CAST(:today AS date), CAST(:today AS date) FROM unnest(CAST(:sites AS uuid[]), CAST(:names AS text[]), "
    "CAST(:rats AS text[]), CAST(:bands AS text[]), CAST(:sectors AS smallint[]), "
    "CAST(:azimuths AS smallint[])) AS u(site, name, rat, band, sector, azimuth) "
    "ON CONFLICT (workspace_id, name) DO UPDATE SET site_id = EXCLUDED.site_id, rat = EXCLUDED.rat, "
    "band = EXCLUDED.band, sector = COALESCE(EXCLUDED.sector, net.cell.sector), "
    "azimuth_deg = COALESCE(EXCLUDED.azimuth_deg, net.cell.azimuth_deg) "
    "RETURNING id, name, (xmax = 0) AS inserted"
)
GROUPS = text(
    "INSERT INTO net.cell_group (id, workspace_id, kind, name) "
    "SELECT u.id, core.current_workspace(), u.kind, u.name FROM unnest(CAST(:ids AS uuid[]), "
    "CAST(:kinds AS text[]), CAST(:names AS text[])) AS u(id, kind, name) "
    "ON CONFLICT (workspace_id, kind, name) DO UPDATE SET name = EXCLUDED.name RETURNING id, kind, name"
)
MEMBERS = text(
    "INSERT INTO net.group_member (workspace_id, group_id, cell_id) "
    "SELECT core.current_workspace(), u.group_id, u.cell_id FROM unnest(CAST(:groups AS uuid[]), "
    "CAST(:cells AS integer[])) AS u(group_id, cell_id) ON CONFLICT DO NOTHING"
)


def _batches[T](items: Sequence[T]) -> Iterator[Sequence[T]]:
    for start in range(0, len(items), BATCH):
        yield items[start : start + BATCH]


async def _sites(session: AsyncSession, parsed: Parsed) -> tuple[dict[str, UUID], int]:
    found: dict[str, UUID] = {}
    added = 0
    codes = sorted(parsed.sites)
    for batch in _batches(codes):
        values = {
            "ids": [uuid7() for _ in batch],
            "codes": list(batch),
            "lats": [parsed.sites[code][0] for code in batch],
            "lons": [parsed.sites[code][1] for code in batch],
        }
        for row in (await session.execute(SITES, values)).all():
            found[row.code] = row.id
            added += 1 if row.inserted else 0
    return found, added


async def _cells(
    session: AsyncSession, cells: Sequence[CellRow], sites: dict[str, UUID]
) -> tuple[dict[str, int], int]:
    found: dict[str, int] = {}
    updated = 0
    today = datetime.now(UTC).date()
    for batch in _batches(cells):
        values = {
            "today": today,
            "sites": [sites[each.site] for each in batch],
            "names": [each.name for each in batch],
            "rats": [each.rat for each in batch],
            "bands": [each.band for each in batch],
            "sectors": [each.sector for each in batch],
            "azimuths": [each.azimuth for each in batch],
        }
        for row in (await session.execute(CELLS, values)).all():
            found[row.name] = row.id
            updated += 0 if row.inserted else 1
    return found, updated


async def _groups(session: AsyncSession, cells: Sequence[CellRow], ids: dict[str, int]) -> int:
    wanted = sorted({pair for each in cells for pair in each.groups})
    made: dict[tuple[str, str], UUID] = {}
    for batch in _batches(wanted):
        values = {
            "ids": [uuid7() for _ in batch],
            "kinds": [p[0] for p in batch],
            "names": [p[1] for p in batch],
        }
        for row in (await session.execute(GROUPS, values)).all():
            made[(row.kind, row.name)] = row.id
    links = [(made[pair], ids[each.name]) for each in cells for pair in each.groups]
    for chunk in _batches(links):
        await session.execute(MEMBERS, {"groups": [p[0] for p in chunk], "cells": [p[1] for p in chunk]})
    return len(made)


async def apply_topology(session: AsyncSession, parsed: Parsed) -> Counts:
    await session.execute(LOCK)
    sites, added = await _sites(session, parsed)
    cells, updated = await _cells(session, parsed.cells, sites)
    groups = await _groups(session, parsed.cells, cells)
    return Counts(parsed.rows_read, len(sites), added, len(cells), updated, groups, parsed.rejected)


# Writes a parsed site list in one transaction: sites, cells and groups upserted, memberships only added.
