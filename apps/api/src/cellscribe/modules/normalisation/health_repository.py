import json
from collections.abc import Mapping, Sequence
from datetime import date, datetime
from typing import NamedTuple
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Date

SOURCE_HEALTH = text(
    "INSERT INTO intake.source_health (workspace_id, source_id, day, score, parts) "
    "VALUES (core.current_workspace(), :source, :day, :score, CAST(:parts AS jsonb)) "
    "ON CONFLICT (workspace_id, source_id, day) DO UPDATE SET score = EXCLUDED.score, "
    "parts = EXCLUDED.parts, computed_at = now()"
)
PRIOR = text(
    "SELECT DISTINCT lr.day, lr.cell_id FROM kpi.load_row lr JOIN intake.load l "
    "ON l.workspace_id = lr.workspace_id AND l.id = lr.load_id "
    "WHERE lr.workspace_id = core.current_workspace() AND l.source_id = :source AND l.id <> :load "
    "AND l.state IN ('loaded', 'superseded') AND lr.day >= :from AND lr.day < :to"
)
ALARMS = text(
    "SELECT slot, alarm_at FROM kpi.definition WHERE workspace_id = core.current_workspace() "
    "AND agg = 'availability' AND alarm_at IS NOT NULL AND retired_at IS NULL ORDER BY slot"
)
THRESHOLD = text(
    "SELECT COALESCE((SELECT b.data_health_threshold FROM core.current_workspace_basics() b), 80)"
)
DAY_SCORES = text(
    "SELECT day, sum((parts ->> 'expected')::integer) AS expected, "
    "sum((parts ->> 'usable')::integer) AS usable, sum((parts ->> 'reported')::integer) AS reported "
    "FROM intake.source_health "
    "WHERE workspace_id = core.current_workspace() AND day = ANY(:days) GROUP BY day"
).bindparams(bindparam("days", type_=ARRAY(Date())))


async def write_source_health(
    session: AsyncSession, source_id: UUID, day: date, score: int, parts: Mapping[str, object]
) -> None:
    values = {"source": source_id, "day": day, "score": score, "parts": json.dumps(parts)}
    await session.execute(SOURCE_HEALTH, values)


async def prior_cells(
    session: AsyncSession, source_id: UUID, load_id: UUID, window: tuple[datetime, datetime]
) -> list[tuple[datetime, int]]:
    values = {"source": source_id, "load": load_id, "from": window[0], "to": window[1]}
    rows = (await session.execute(PRIOR, values)).all()
    return [(row.day, int(row.cell_id)) for row in rows]


async def availability_alarms(session: AsyncSession) -> dict[int, float]:
    rows = (await session.execute(ALARMS)).all()
    return {int(row.slot): float(row.alarm_at) for row in rows}


async def health_threshold(session: AsyncSession) -> int:
    found = await session.scalar(THRESHOLD)
    return int(found) if found is not None else 80


class DayScore(NamedTuple):
    expected: int
    usable: int
    reported: int


async def day_scores(session: AsyncSession, days: Sequence[date]) -> dict[date, DayScore]:
    rows = (await session.execute(DAY_SCORES, {"days": list(days)})).all()
    return {row.day: DayScore(int(row.expected), int(row.usable), int(row.reported)) for row in rows}


# Data-health queries: source health rows, the cells reported earlier, availability alarms and the threshold.
