from collections.abc import Sequence
from datetime import datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import DateTime, Integer, SmallInteger, Text

from cellscribe.modules.normalisation.facts import Chunk

CHUNK_ROWS = 5_000
INTS = ARRAY(Integer())
MERGE = text(
    "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, num, den, flags, why) "
    "SELECT core.current_workspace(), v.cell, v.start, :load, CAST(v.val AS real[]), CAST(v.num AS real[]), "
    "CAST(v.den AS real[]), v.flags, CAST(v.why AS smallint[]) "
    "FROM unnest(:cells, :starts, :vals, :nums, :dens, :flags, :whys) "
    "AS v(cell, start, val, num, den, flags, why) "
    "ON CONFLICT (workspace_id, cell_id, period_start) DO UPDATE SET "
    "val = kpi.merge_slots(cell_day.val, EXCLUDED.val, :slots), "
    "num = kpi.merge_slots(cell_day.num, EXCLUDED.num, :slots), "
    "den = kpi.merge_slots(cell_day.den, EXCLUDED.den, :slots), "
    "why = kpi.merge_slots(cell_day.why, EXCLUDED.why, :slots), "
    "load_id = EXCLUDED.load_id, "
    "flags = cell_day.flags | EXCLUDED.flags | CASE WHEN EXISTS (SELECT 1 FROM unnest(:slots) AS s(slot) "
    "WHERE cell_day.val[s.slot] IS NOT NULL OR cell_day.num[s.slot] IS NOT NULL) THEN 4 ELSE 0 END"
).bindparams(
    bindparam("cells", type_=INTS),
    bindparam("starts", type_=ARRAY(DateTime(timezone=True))),
    bindparam("vals", type_=ARRAY(Text())),
    bindparam("nums", type_=ARRAY(Text())),
    bindparam("dens", type_=ARRAY(Text())),
    bindparam("flags", type_=ARRAY(SmallInteger())),
    bindparam("whys", type_=ARRAY(Text())),
    bindparam("slots", type_=ARRAY(SmallInteger())),
)
LOAD_ROWS = text(
    "INSERT INTO kpi.load_row (workspace_id, load_id, cell_id, day, file_row) "
    "SELECT core.current_workspace(), :load, v.cell, v.day, v.file_row "
    "FROM unnest(:cells, :days, :rows) AS v(cell, day, file_row)"
).bindparams(
    bindparam("cells", type_=INTS),
    bindparam("days", type_=ARRAY(DateTime(timezone=True))),
    bindparam("rows", type_=INTS),
)
CLEAR = text(
    "UPDATE kpi.cell_day cd SET val = kpi.merge_slots(cd.val, CAST(NULL AS real[]), r.slots), "
    "num = kpi.merge_slots(cd.num, CAST(NULL AS real[]), r.slots), "
    "den = kpi.merge_slots(cd.den, CAST(NULL AS real[]), r.slots), "
    "why = kpi.merge_slots(cd.why, CAST(NULL AS smallint[]), r.slots), flags = cd.flags | 4 "
    "FROM kpi.load_row lr, intake.load r WHERE r.id = :replaced "
    "AND r.workspace_id = core.current_workspace() AND r.state = 'loaded' AND r.slots IS NOT NULL "
    "AND lr.workspace_id = r.workspace_id AND lr.load_id = r.id "
    "AND cd.workspace_id = r.workspace_id AND cd.cell_id = lr.cell_id AND cd.period_start = lr.day "
    "AND NOT EXISTS (SELECT 1 FROM kpi.load_row n JOIN intake.load nl ON nl.workspace_id = n.workspace_id "
    "AND nl.id = n.load_id WHERE n.workspace_id = r.workspace_id AND n.cell_id = lr.cell_id "
    "AND n.day = lr.day AND nl.id <> r.id AND (nl.started_at, nl.id) > (r.started_at, r.id) "
    "AND nl.state = 'loaded' AND nl.slots && r.slots)"
)
REPLACE = text(
    "UPDATE intake.load SET state = 'superseded', superseded_by = :new "
    "WHERE id = :replaced AND workspace_id = core.current_workspace() AND state = 'loaded' AND id <> :new"
)
COVERED = text(
    "UPDATE intake.load l SET state = 'superseded', superseded_by = n.id FROM intake.load n "
    "WHERE n.id = :new AND n.workspace_id = core.current_workspace() AND l.workspace_id = n.workspace_id "
    "AND l.id <> n.id AND l.source_id = n.source_id AND l.state = 'loaded' AND l.slots IS NOT NULL "
    "AND l.slots && n.slots AND l.first_day <= n.last_day AND l.last_day >= n.first_day "
    "AND (l.started_at, l.id) < (n.started_at, n.id) AND NOT EXISTS ("
    "SELECT 1 FROM generate_series(l.first_day, l.last_day, interval '1 day') AS g(d) "
    "CROSS JOIN unnest(l.slots) AS s(slot) WHERE NOT EXISTS ("
    "SELECT 1 FROM intake.load m WHERE m.workspace_id = l.workspace_id AND m.source_id = l.source_id "
    "AND m.id <> l.id AND (m.state = 'loaded' OR m.id = n.id) "
    "AND (m.started_at, m.id) > (l.started_at, l.id) "
    "AND g.d::date BETWEEN m.first_day AND m.last_day AND s.slot = ANY (m.slots)))"
)


async def merge_chunk(
    session: AsyncSession,
    load_id: UUID,
    keys: tuple[Sequence[int], Sequence[datetime]],
    chunk: Chunk,
    slots: Sequence[int],
) -> None:
    values = {
        "load": load_id,
        "cells": list(keys[0]),
        "starts": list(keys[1]),
        "vals": chunk.vals,
        "nums": chunk.nums,
        "dens": chunk.dens,
        "flags": chunk.flags,
        "whys": chunk.whys,
        "slots": list(slots),
    }
    await session.execute(MERGE, values)


async def insert_load_rows(
    session: AsyncSession,
    load_id: UUID,
    keys: tuple[Sequence[int], Sequence[datetime]],
    rows: Sequence[int],
) -> None:
    values = {"load": load_id, "cells": list(keys[0]), "days": list(keys[1]), "rows": list(rows)}
    await session.execute(LOAD_ROWS, values)


async def clear_replaced(session: AsyncSession, replaced: UUID) -> None:
    await session.execute(CLEAR, {"replaced": replaced})


async def supersede(session: AsyncSession, new: UUID, replaced: UUID | None) -> None:
    if replaced is not None:
        await session.execute(REPLACE, {"new": new, "replaced": replaced})
    await session.execute(COVERED, {"new": new})


# The fact writes: merge by slot into kpi.cell_day, the load's lineage rows, and both kinds of superseding.
