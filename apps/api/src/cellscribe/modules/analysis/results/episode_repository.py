from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

GROUPS = text(
    "SELECT g.id, g.name, g.severity, g.started_on, g.ended_on, g.cell_count, g.site_count, g.family, "
    "g.confidence_pct, g.kpi_slots, CASE g.severity WHEN 'critical' THEN 0 WHEN 'major' THEN 1 "
    "ELSE 2 END AS sev FROM analysis.episode_group g "
    "WHERE g.workspace_id = core.current_workspace() AND g.run_id = :run AND (CAST(:sev AS integer) "
    "IS NULL OR "
    "(CASE g.severity WHEN 'critical' THEN 0 WHEN 'major' THEN 1 ELSE 2 END, -g.cell_count, "
    "g.started_on, g.id) > (:sev, :cells, :started, CAST(:id AS uuid))) "
    "ORDER BY sev, g.cell_count DESC, g.started_on, g.id LIMIT :lim"
)
MAIN_KPI = text(
    "SELECT DISTINCT ON (t.group_id) t.group_id, t.slot, t.band_low, t.band_high, t.cells FROM ("
    "SELECT group_id, slot, count(*) AS n, sum(impact) AS imp, "
    "percentile_cont(0.5) WITHIN GROUP (ORDER BY band_low) AS band_low, "
    "percentile_cont(0.5) WITHIN GROUP (ORDER BY band_high) AS band_high, "
    "(array_agg(cell_id ORDER BY impact DESC))[1:25] AS cells FROM analysis.issue "
    "WHERE workspace_id = core.current_workspace() AND group_id = ANY(:ids) GROUP BY group_id, slot) t "
    "ORDER BY t.group_id, t.n DESC, t.imp DESC, t.slot"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
GROUP_SLOTS = text(
    "SELECT group_id, array_agg(DISTINCT slot) AS slots FROM analysis.issue WHERE workspace_id = "
    "core.current_workspace() "
    "AND group_id = ANY(:ids) GROUP BY group_id"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))


@dataclass(frozen=True)
class EpisodeAfter:
    sev: int
    cells: int
    started: date
    id: UUID


async def groups(
    session: AsyncSession, run_id: UUID, after: EpisodeAfter | None, limit: int
) -> Sequence[RowMapping]:
    values = {
        "run": run_id,
        "lim": limit,
        "sev": None if after is None else after.sev,
        "cells": 0 if after is None else after.cells,
        "started": date.min if after is None else after.started,
        "id": run_id if after is None else after.id,
    }
    return (await session.execute(GROUPS, values)).mappings().all()


async def main_kpis(session: AsyncSession, ids: list[UUID]) -> dict[UUID, RowMapping]:
    rows = (await session.execute(MAIN_KPI, {"ids": ids})).mappings().all()
    return {each["group_id"]: each for each in rows}


async def slots_of(session: AsyncSession, ids: list[UUID]) -> dict[UUID, list[int]]:
    rows = (await session.execute(GROUP_SLOTS, {"ids": ids})).all()
    return {row.group_id: [int(each) for each in row.slots] for row in rows}


# The queries behind listEpisodes: a run's groups in keyset order, each group's main KPI and KPI slots.
