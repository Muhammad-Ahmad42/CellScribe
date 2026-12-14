from collections.abc import Sequence
from datetime import date

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer

from cellscribe.modules.analysis.results.issue_repository import DAY_BASE

DAY_ISSUES = (
    ", picked AS (SELECT b.id, b.cell_id, b.slot, b.value, b.baseline, b.severity, b.impact "
    "FROM base b WHERE b.cell_id = ANY(:cells)) SELECT * FROM picked ORDER BY "
    "CASE severity WHEN 'critical' THEN 0 WHEN 'major' THEN 1 ELSE 2 END, impact DESC, id"
)
HISTORY = text(
    "SELECT * FROM (SELECT DISTINCT ON (i.day, i.slot) i.id, i.day, i.slot, i.value, i.baseline, "
    "i.severity, i.not_enough_data, i.impact, c.code AS cause_code, c.family AS cause_family, "
    "c.probability, COALESCE(s.state, 'new') AS state FROM analysis.issue i "
    "JOIN analysis.run r ON r.workspace_id = i.workspace_id AND r.id = i.run_id AND r.state = 'done' "
    "AND r.superseded_by IS NULL LEFT JOIN analysis.cause c ON c.workspace_id = i.workspace_id "
    "AND c.issue_id = i.id AND c.rank = 1 LEFT JOIN workflow.issue_state s "
    "ON s.workspace_id = i.workspace_id AND s.issue_id = i.id "
    "WHERE i.workspace_id = core.current_workspace() AND i.cell_id = :cell "
    "AND (CAST(:first AS date) IS NULL OR i.day >= CAST(:first AS date)) "
    "AND (CAST(:last AS date) IS NULL OR i.day <= CAST(:last AS date)) "
    "ORDER BY i.day DESC, i.slot, COALESCE(r.finished_at, r.started_at) DESC, i.id) d "
    "ORDER BY d.day DESC, d.impact DESC, d.id LIMIT :lim OFFSET :off"
)


async def day_issues(session: AsyncSession, day: date, cells: Sequence[int]) -> Sequence[RowMapping]:
    statement = text(DAY_BASE + DAY_ISSUES).bindparams(bindparam("cells", type_=ARRAY(Integer())))
    return (await session.execute(statement, {"day": day, "cells": list(cells)})).mappings().all()


async def history(
    session: AsyncSession, cell_id: int, days: tuple[date | None, date | None], page: tuple[int, int]
) -> Sequence[RowMapping]:
    values = {
        "cell": cell_id,
        "first": days[0],
        "last": days[1],
        "off": page[0],
        "lim": page[1],
    }
    return (await session.execute(HISTORY, values)).mappings().all()


# The cell views' queries: a day's issues on some cells, and one cell's issues by day with cause and triage.
