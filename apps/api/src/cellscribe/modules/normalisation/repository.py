import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Date, Integer, SmallInteger, Text

from cellscribe.modules.normalisation.staging import Reject

CHUNK = 10_000
KNOWN = text(
    "SELECT name, id FROM net.cell WHERE workspace_id = core.current_workspace() AND name = ANY(:names)"
).bindparams(bindparam("names", type_=ARRAY(Text())))
NEW_CELLS = text(
    "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
    "SELECT core.current_workspace(), n, :rat, :day, :day FROM unnest(:names) AS n "
    "ON CONFLICT (workspace_id, name) DO NOTHING"
).bindparams(bindparam("names", type_=ARRAY(Text())))
WIDEN = text(
    "UPDATE net.cell c SET first_seen = least(c.first_seen, v.first), "
    "last_seen = greatest(c.last_seen, v.last) "
    "FROM unnest(:ids, :firsts, :lasts) AS v(id, first, last) "
    "WHERE c.workspace_id = core.current_workspace() AND c.id = v.id "
    "AND (c.first_seen > v.first OR c.last_seen < v.last)"
).bindparams(
    bindparam("ids", type_=ARRAY(Integer())),
    bindparam("firsts", type_=ARRAY(Date())),
    bindparam("lasts", type_=ARRAY(Date())),
)
LOCK = text(
    "SELECT pg_advisory_xact_lock("
    "hashtextextended('normalisation.load:' || core.current_workspace()::text, 0))"
)
REJECTS = text(
    "INSERT INTO intake.reject (workspace_id, load_id, row_number, column_name, reason_code, detail) "
    "SELECT core.current_workspace(), :load, v.n, v.col, v.code, v.detail "
    "FROM unnest(:rows, :cols, :codes, :details) AS v(n, col, code, detail)"
).bindparams(
    bindparam("rows", type_=ARRAY(Integer())),
    bindparam("cols", type_=ARRAY(Text())),
    bindparam("codes", type_=ARRAY(Text())),
    bindparam("details", type_=ARRAY(Text())),
)
COUNTS = text(
    "UPDATE intake.load SET rows_read = :rows_read, rows_loaded = :rows_loaded, rows_rejected = :rejected, "
    "cells_expected = :expected, cells_reported = :reported, health_score = :score, "
    "health_parts = CAST(:parts AS jsonb), slots = :slots, slash_zero = :slash_zero, nil = :nil, "
    "columns_unmapped = :unmapped, first_day = :first, last_day = :last, "
    "column_map_id = (SELECT m.id FROM kpi.column_map m WHERE m.workspace_id = intake.load.workspace_id "
    "AND m.source_id = intake.load.source_id AND m.version = :map_version) "
    "WHERE id = :id AND workspace_id = core.current_workspace()"
).bindparams(bindparam("slots", type_=ARRAY(SmallInteger())))
ENQUEUE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)


@dataclass(frozen=True)
class LoadCounts:
    rows_read: int
    rows_loaded: int
    rejected: int
    expected: int | None
    reported: int | None
    score: int | None
    parts: Mapping[str, object]
    slots: Sequence[int]
    slash_zero: int
    nil: int
    unmapped: int
    first: date | None
    last: date | None
    map_version: int


async def known_cells(session: AsyncSession, names: Sequence[str]) -> dict[str, int]:
    found: dict[str, int] = {}
    for start in range(0, len(names), CHUNK):
        rows = await session.execute(KNOWN, {"names": list(names[start : start + CHUNK])})
        found.update({str(row.name): int(row.id) for row in rows})
    return found


async def create_cells(session: AsyncSession, names: Sequence[str], rat: str, day: date) -> None:
    for start in range(0, len(names), CHUNK):
        values = {"names": list(names[start : start + CHUNK]), "rat": rat, "day": day}
        await session.execute(NEW_CELLS, values)


async def widen_seen(session: AsyncSession, seen: Mapping[int, tuple[date, date]]) -> None:
    ids = list(seen)
    firsts, lasts = [seen[i][0] for i in ids], [seen[i][1] for i in ids]
    for start in range(0, len(ids), CHUNK):
        stop = start + CHUNK
        await session.execute(
            WIDEN, {"ids": ids[start:stop], "firsts": firsts[start:stop], "lasts": lasts[start:stop]}
        )


async def lock_workspace(session: AsyncSession) -> None:
    await session.execute(LOCK)


async def store_rejects(session: AsyncSession, load_id: UUID, rejects: Sequence[Reject]) -> None:
    if not rejects:
        return
    values = {
        "load": load_id,
        "rows": [r.row_number for r in rejects],
        "cols": [r.column_name for r in rejects],
        "codes": [r.code for r in rejects],
        "details": [r.detail for r in rejects],
    }
    await session.execute(REJECTS, values)


async def write_counts(session: AsyncSession, load_id: UUID, counts: LoadCounts) -> None:
    values = {
        "id": load_id,
        "rows_read": counts.rows_read,
        "rows_loaded": counts.rows_loaded,
        "rejected": counts.rejected,
        "expected": counts.expected,
        "reported": counts.reported,
        "score": counts.score,
        "parts": json.dumps(counts.parts),
        "slots": list(counts.slots) or None,
        "slash_zero": counts.slash_zero,
        "nil": counts.nil,
        "unmapped": counts.unmapped,
        "first": counts.first,
        "last": counts.last,
        "map_version": counts.map_version,
    }
    await session.execute(COUNTS, values)


async def enqueue(session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe: str) -> int:
    values = {"kind": kind, "payload": dict(payload), "dedupe": dedupe}
    return int(await session.scalar(ENQUEUE, values) or 0)


# The load's own queries: cells, the lock, rejects, counts, source health, settings and hand-over jobs.
