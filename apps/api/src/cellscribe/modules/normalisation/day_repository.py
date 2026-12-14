from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import DateTime

DAYS = text(
    "WITH covered AS (SELECT g.d::date AS day, l.id, l.state, l.started_at, f.received_at "
    "FROM intake.load l JOIN intake.file f ON f.workspace_id = l.workspace_id AND f.id = l.file_id "
    "CROSS JOIN LATERAL generate_series(l.first_day, l.last_day, interval '1 day') AS g(d) "
    "WHERE l.workspace_id = core.current_workspace() AND l.first_day IS NOT NULL "
    "AND (l.state = 'loaded' OR (CAST(:failed AS boolean) AND l.state = 'failed' AND NOT EXISTS ("
    "SELECT 1 FROM intake.load x WHERE x.workspace_id = l.workspace_id AND x.file_id = l.file_id "
    "AND (x.started_at, x.id) > (l.started_at, l.id))))), "
    "page AS (SELECT day FROM covered WHERE CAST(:before AS date) IS NULL OR day < :before "
    "GROUP BY day ORDER BY day DESC LIMIT :n) "
    "SELECT c.day, (array_agg(c.id ORDER BY c.started_at DESC, c.id DESC))[1] AS load_id, "
    "(array_agg(c.state ORDER BY c.started_at DESC, c.id DESC))[1] AS state, "
    "count(*) FILTER (WHERE c.state = 'loaded') AS file_count, max(c.received_at) AS arrived_at "
    "FROM covered c JOIN page USING (day) GROUP BY c.day ORDER BY c.day DESC"
)
CELLS = text(
    "WITH wanted AS (SELECT c.id, c.name FROM net.cell c WHERE c.workspace_id = core.current_workspace() "
    "AND c.first_seen <= :last AND c.last_seen >= CAST(:first AS date) - 7 "
    "AND (CAST(:q AS text) IS NULL OR c.name ILIKE '%' || :q || '%' ESCAPE '\\')), "
    "seen AS (SELECT cd.cell_id, count(*) AS reported, count(*) FILTER (WHERE cd.flags & 1 = 1) AS outage, "
    "sum((SELECT count(*) FROM unnest(cd.why) w WHERE w = 1)) AS slash_zero, "
    "sum((SELECT count(*) FROM unnest(cd.why) w WHERE w = 2)) AS nil FROM kpi.cell_day cd "
    "WHERE cd.workspace_id = core.current_workspace() AND cd.period_start = ANY(:starts) "
    "GROUP BY cd.cell_id), "
    "found AS (SELECT w.id AS cell_id, w.name, CAST(:total AS integer) AS days_expected, "
    "COALESCE(s.reported, 0) AS days_reported, "
    "greatest(CAST(:total AS integer) - COALESCE(s.reported, 0), 0) AS missing_days, "
    "COALESCE(s.outage, 0) AS outage_days, COALESCE(s.slash_zero, 0) AS slash_zero, "
    "COALESCE(s.nil, 0) AS nil FROM wanted w LEFT JOIN seen s ON s.cell_id = w.id) "
    "SELECT * FROM found WHERE (missing_days > 0 OR outage_days > 0 OR slash_zero > 0 OR nil > 0) "
    "AND (CAST(:m AS integer) IS NULL OR missing_days < :m OR (missing_days = :m AND (outage_days < :o "
    "OR (outage_days = :o AND name > :nm)))) "
    "ORDER BY missing_days DESC, outage_days DESC, name LIMIT :n"
).bindparams(bindparam("starts", type_=ARRAY(DateTime(timezone=True))))


@dataclass(frozen=True)
class DayRow:
    day: date
    load_id: UUID
    state: str
    file_count: int
    arrived_at: datetime


@dataclass(frozen=True)
class CellFinding:
    cell_id: int
    name: str
    days_expected: int
    days_reported: int
    missing_days: int
    outage_days: int
    slash_zero: int
    nil: int


@dataclass(frozen=True)
class CellAfter:
    missing: int
    outage: int
    name: str


@dataclass(frozen=True)
class CellQuery:
    first: date
    last: date
    starts: Sequence[datetime]
    q: str | None


def like_text(raw: str) -> str:
    return raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


async def day_rows(session: AsyncSession, before: date | None, count: int, with_failed: bool) -> list[DayRow]:
    values = {"failed": with_failed, "before": before, "n": count}
    rows = (await session.execute(DAYS, values)).all()
    return [DayRow(**row._asdict()) for row in rows]


async def cell_findings(
    session: AsyncSession, query: CellQuery, after: CellAfter | None, count: int
) -> list[CellFinding]:
    values = {
        "first": query.first,
        "last": query.last,
        "starts": list(query.starts),
        "total": len(query.starts),
        "q": None if query.q is None else like_text(query.q),
        "m": None if after is None else after.missing,
        "o": 0 if after is None else after.outage,
        "nm": "" if after is None else after.name,
        "n": count,
    }
    rows = (await session.execute(CELLS, values)).all()
    return [
        CellFinding(
            int(r.cell_id),
            r.name,
            int(r.days_expected),
            int(r.days_reported),
            int(r.missing_days),
            int(r.outage_days),
            int(r.slash_zero),
            int(r.nil),
        )
        for r in rows
    ]


# The queries behind the day lists and a load's cell findings, both paged by keyset.
