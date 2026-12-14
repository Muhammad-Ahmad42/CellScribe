from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer

DAY_BASE = (
    "WITH cur AS (SELECT id, scope_kind, scope, COALESCE(finished_at, started_at) AS fin, started_at "
    "FROM analysis.run WHERE workspace_id = core.current_workspace() AND day = :day AND state = 'done' "
    "AND superseded_by IS NULL), "
    "base AS (SELECT i.*, row_number() OVER (ORDER BY i.impact DESC, r.fin DESC, i.rank, i.id) AS pos "
    "FROM analysis.issue i JOIN cur r ON r.id = i.run_id WHERE i.workspace_id = core.current_workspace() "
    "AND NOT EXISTS (SELECT 1 FROM cur r2 WHERE (r2.fin, r2.started_at, r2.id) > (r.fin, "
    "r.started_at, r.id) "
    "AND NOT COALESCE((r2.scope -> 'excluded_cell_ids') @> to_jsonb(i.cell_id), false) "
    "AND (jsonb_typeof(r2.scope -> 'cell_ids') IS DISTINCT FROM 'array' "
    "OR (r2.scope -> 'cell_ids') @> to_jsonb(i.cell_id)) "
    "AND (jsonb_typeof(r2.scope -> 'kpi_slots') IS DISTINCT FROM 'array' "
    "OR (r2.scope -> 'kpi_slots') @> to_jsonb(i.slot))))"
)
RUN_BASE = (
    "WITH base AS (SELECT i.*, i.rank AS pos FROM analysis.issue i "
    "WHERE i.workspace_id = core.current_workspace() AND i.run_id = :run)"
)
PAGE = (
    ", shown AS (SELECT b.*, r.state AS run_state, r.superseded_by AS run_superseded, "
    "ep.started_on AS ep_start, ep.ended_on AS ep_end, g.name AS group_name, g.family AS group_family, "
    "g.site_count AS group_sites, "
    "(ep.id IS NOT NULL AND (ep.started_on < b.day OR COALESCE(ep.ended_on, ep.started_on) > "
    "ep.started_on)) "
    "AS ep_long FROM base b JOIN analysis.run r ON r.workspace_id = b.workspace_id AND r.id = b.run_id "
    "LEFT JOIN analysis.episode ep ON ep.workspace_id = b.workspace_id AND ep.id = b.episode_id "
    "LEFT JOIN analysis.episode_group g ON g.workspace_id = b.workspace_id AND g.id = b.group_id "
    "WHERE (CAST(:cells AS integer[]) IS NULL OR b.cell_id = ANY(CAST(:cells AS integer[])))), "
    "keyed AS (SELECT s.*, COALESCE(s.group_id, CASE WHEN s.ep_long THEN s.episode_id END) AS ekey, "
    "min(s.pos) OVER (PARTITION BY COALESCE(s.group_id, CASE WHEN s.ep_long THEN s.episode_id END)) AS top "
    "FROM shown s) "
    "SELECT k.*, c.code AS cause_code, c.family AS cause_family, c.probability AS cause_probability "
    "FROM keyed k LEFT JOIN analysis.cause c ON c.workspace_id = k.workspace_id AND c.issue_id = k.id "
    "AND c.rank = 1 WHERE (CAST(:severity AS text) IS NULL OR k.severity = :severity) "
    "AND (NOT :one OR k.ekey IS NULL OR k.pos = k.top) AND k.pos > :after ORDER BY k.pos LIMIT :lim"
)
COUNTS = (
    ", shown AS (SELECT severity FROM base WHERE (CAST(:cells AS integer[]) IS NULL "
    "OR cell_id = ANY(CAST(:cells AS integer[])))) "
    "SELECT count(*) AS total, count(*) FILTER (WHERE severity = 'critical') AS critical, "
    "count(*) FILTER (WHERE severity = 'major') AS major, "
    "count(*) FILTER (WHERE severity = 'minor') AS minor FROM shown"
)
LEAD = text(
    "SELECT id, cell_count FROM analysis.run WHERE workspace_id = core.current_workspace() AND day = "
    ":day AND state = 'done' "
    "AND superseded_by IS NULL ORDER BY (scope_kind = 'day') DESC, COALESCE(finished_at, started_at) DESC, "
    "id LIMIT 1"
)
LATEST_DAY = text(
    "SELECT max(day) FROM analysis.run WHERE workspace_id = core.current_workspace() AND state = "
    "'done' AND superseded_by IS NULL"
)
RUN_ROW = text(
    "SELECT id, day, kind, state, superseded_by, cell_count FROM analysis.run "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)


@dataclass(frozen=True)
class IssueFilter:
    severity: str | None
    cells: Sequence[int] | None
    one_per_episode: bool
    after: int
    limit: int


async def issue_rows(
    session: AsyncSession, base: str, scope: dict[str, object], pick: IssueFilter
) -> Sequence[RowMapping]:
    values = {
        **scope,
        "severity": pick.severity,
        "cells": None if pick.cells is None else list(pick.cells),
        "one": pick.one_per_episode,
        "after": pick.after,
        "lim": pick.limit,
    }
    statement = text(base + PAGE).bindparams(bindparam("cells", type_=ARRAY(Integer())))
    return (await session.execute(statement, values)).mappings().all()


async def severity_counts(
    session: AsyncSession, base: str, scope: dict[str, object], cells: Sequence[int] | None
) -> RowMapping:
    values = {**scope, "cells": None if cells is None else list(cells)}
    statement = text(base + COUNTS).bindparams(bindparam("cells", type_=ARRAY(Integer())))
    return (await session.execute(statement, values)).mappings().one()


async def lead_run(session: AsyncSession, day: date) -> RowMapping | None:
    return (await session.execute(LEAD, {"day": day})).mappings().first()


async def latest_day(session: AsyncSession) -> date | None:
    found = await session.scalar(LATEST_DAY)
    return found if isinstance(found, date) else None


async def run_row(session: AsyncSession, run_id: UUID) -> RowMapping | None:
    return (await session.execute(RUN_ROW, {"id": run_id})).mappings().first()


# The queries of the issue list: the day view (latest finished run per cell and KPI), a run's issues, counts.
