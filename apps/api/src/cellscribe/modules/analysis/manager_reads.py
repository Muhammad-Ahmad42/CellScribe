from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from sqlalchemy import Row, text
from sqlalchemy.ext.asyncio import AsyncSession

LATEST_DAY = text(
    "SELECT max(day) FROM analysis.run WHERE workspace_id = core.current_workspace() "
    "AND scope_kind = 'day' AND state = 'done' AND superseded_by IS NULL"
)
DAY_FIGURES = text(
    "WITH cur AS (SELECT DISTINCT ON (day) id, day, health_score FROM analysis.run "
    "WHERE workspace_id = core.current_workspace() AND scope_kind = 'day' AND state = 'done' "
    "AND superseded_by IS NULL AND day BETWEEN :first AND :last ORDER BY day, started_at DESC, id), "
    "counts AS (SELECT cur.day, count(*) AS total, "
    "count(*) FILTER (WHERE i.severity = 'critical') AS critical, "
    "count(*) FILTER (WHERE i.severity = 'major') AS major FROM cur JOIN analysis.issue i "
    "ON i.workspace_id = core.current_workspace() AND i.run_id = cur.id GROUP BY cur.day), "
    "cells AS (SELECT cur.day, i.cell_id, max(i.users) AS users, max(i.failed) AS failed, "
    "min(i.users_missing) AS users_missing, min(i.failed_missing) AS failed_missing FROM cur "
    "JOIN analysis.issue i ON i.workspace_id = core.current_workspace() AND i.run_id = cur.id "
    "GROUP BY cur.day, i.cell_id), "
    "impact AS (SELECT day, sum(users) AS users, sum(failed) AS failed, "
    "min(users_missing) AS users_missing, min(failed_missing) AS failed_missing FROM cells GROUP BY day) "
    "SELECT cur.day, cur.health_score, COALESCE(counts.total, 0) AS total, "
    "COALESCE(counts.critical, 0) AS critical, COALESCE(counts.major, 0) AS major, impact.users, "
    "impact.failed, impact.users_missing, impact.failed_missing FROM cur "
    "LEFT JOIN counts ON counts.day = cur.day LEFT JOIN impact ON impact.day = cur.day ORDER BY cur.day"
)
RUN_ISSUES = text(
    "SELECT i.id, i.cell_id, i.slot, i.severity, COALESCE(r.finished_at, r.started_at) AS raised_at "
    "FROM analysis.issue i JOIN analysis.run r ON r.workspace_id = i.workspace_id AND r.id = i.run_id "
    "WHERE i.workspace_id = core.current_workspace() AND r.id = (SELECT id FROM analysis.run "
    "WHERE workspace_id = core.current_workspace() AND scope_kind = 'day' AND state = 'done' "
    "AND superseded_by IS NULL ORDER BY day DESC, started_at DESC, id LIMIT 1) "
    "ORDER BY i.rank LIMIT :limit"
)


@dataclass(frozen=True)
class DayFigures:
    day: date
    health_score: int | None
    total: int
    critical: int
    major: int
    users: int | None
    users_missing: str | None
    failed: int | None
    failed_missing: str | None


@dataclass(frozen=True)
class RunIssue:
    id: UUID
    cell_id: int
    slot: int
    severity: str
    raised_at: datetime


async def latest_day(session: AsyncSession) -> date | None:
    found = await session.scalar(LATEST_DAY)
    return found if isinstance(found, date) else None


def figures_of(row: Row[tuple[object, ...]]) -> DayFigures:
    found = row._mapping
    total = int(found["total"])
    users, failed = found["users"], found["failed"]
    empty = total == 0
    return DayFigures(
        day=found["day"],
        health_score=found["health_score"],
        total=total,
        critical=int(found["critical"]),
        major=int(found["major"]),
        users=0 if empty else None if users is None else int(users),
        users_missing=None if empty or users is not None else found["users_missing"],
        failed=0 if empty else None if failed is None else int(failed),
        failed_missing=None if empty or failed is not None else found["failed_missing"],
    )


async def day_figures(session: AsyncSession, first: date, last: date) -> list[DayFigures]:
    rows = (await session.execute(DAY_FIGURES, {"first": first, "last": last})).all()
    return [figures_of(each) for each in rows]


async def run_issues_of_latest_day(session: AsyncSession, limit: int = 5000) -> list[RunIssue]:
    rows = (await session.execute(RUN_ISSUES, {"limit": limit})).all()
    return [RunIssue(r.id, int(r.cell_id), int(r.slot), str(r.severity), r.raised_at) for r in rows]


# The manager pages' reads of analysis: the latest day, each day's issue and impact figures, the open issues.
