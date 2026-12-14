from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

LATEST = text(
    "SELECT max(day) FROM analysis.run WHERE workspace_id = core.current_workspace() "
    "AND state = 'done' AND superseded_by IS NULL"
)
SIGNATURES = text(
    "SELECT id, code, family, name, rule, version FROM analysis.fault_signature "
    "WHERE workspace_id = core.current_workspace() AND retired_at IS NULL AND (CAST(:family AS text) "
    "IS NULL OR family = :family)"
)
ONE_SIGNATURE = text(
    "SELECT id, code, family, name, rule, version FROM analysis.fault_signature "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
COUNTS = text(
    "WITH cur AS (SELECT id FROM analysis.run WHERE workspace_id = core.current_workspace() "
    "AND state = 'done' AND superseded_by IS NULL "
    "AND day > :since AND day <= :latest), "
    "fired AS (SELECT DISTINCT c.signature_id, i.cell_id, i.day FROM analysis.cause c "
    "JOIN analysis.issue i ON i.workspace_id = c.workspace_id AND i.id = c.issue_id "
    "JOIN cur ON cur.id = i.run_id WHERE c.workspace_id = core.current_workspace() AND "
    "c.signature_id IS NOT NULL "
    "AND (CAST(:ids AS uuid[]) IS NULL OR c.signature_id = ANY(CAST(:ids AS uuid[])))) "
    "SELECT signature_id, count(*) FILTER (WHERE day = :latest) AS today, count(*) AS total, "
    "max(day) AS last_day FROM fired GROUP BY signature_id"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
ISSUES = text(
    "SELECT i.id, i.cell_id, i.slot, i.severity, i.day, i.rank FROM analysis.issue i "
    "JOIN analysis.run r ON r.workspace_id = i.workspace_id AND r.id = i.run_id "
    "AND r.state = 'done' AND r.superseded_by IS NULL "
    "WHERE i.workspace_id = core.current_workspace() AND EXISTS (SELECT 1 FROM analysis.cause c "
    "WHERE c.workspace_id = i.workspace_id AND c.issue_id = i.id AND c.signature_id = :signature) "
    "AND (CAST(:day AS date) IS NULL OR i.day < :day OR (i.day = :day AND (i.rank, i.id) > (:rank, :id))) "
    "ORDER BY i.day DESC, i.rank, i.id LIMIT :lim"
).bindparams(bindparam("id", type_=Uuid()))
LONG_AGO = 90


@dataclass(frozen=True)
class Counts:
    today: int
    total: int
    last_day: date


@dataclass(frozen=True)
class IssueAfter:
    day: date
    rank: int
    id: UUID


async def latest_counted_day(session: AsyncSession) -> date | None:
    found = await session.scalar(LATEST)
    return found if isinstance(found, date) else None


async def signatures(session: AsyncSession, family: str | None) -> Sequence[RowMapping]:
    return (await session.execute(SIGNATURES, {"family": family})).mappings().all()


async def one_signature(session: AsyncSession, signature_id: UUID) -> RowMapping | None:
    return (await session.execute(ONE_SIGNATURE, {"id": signature_id})).mappings().first()


async def counts(
    session: AsyncSession, latest: date, ids: Sequence[UUID] | None = None
) -> dict[UUID, Counts]:
    since = date.fromordinal(latest.toordinal() - LONG_AGO)
    values = {"since": since, "latest": latest, "ids": None if ids is None else list(ids)}
    rows = (await session.execute(COUNTS, values)).all()
    return {row.signature_id: Counts(int(row.today), int(row.total), row.last_day) for row in rows}


async def signature_issues(
    session: AsyncSession, signature_id: UUID, after: IssueAfter | None, limit: int
) -> Sequence[RowMapping]:
    values = {
        "signature": signature_id,
        "day": None if after is None else after.day,
        "rank": 0 if after is None else after.rank,
        "id": signature_id if after is None else after.id,
        "lim": limit,
    }
    return (await session.execute(ISSUES, values)).mappings().all()


# The queries behind D7: the rules, their counts over current runs, and the issues a rule raised.
