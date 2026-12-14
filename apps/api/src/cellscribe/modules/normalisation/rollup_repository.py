from collections.abc import Mapping, Sequence
from datetime import date, datetime

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Date, DateTime, Integer, SmallInteger, Text, Uuid

ROLL = text(
    "SELECT g.group_id, p.day, s.slot, s.agg, "
    "count(*) FILTER (WHERE cd.val[s.slot] IS NOT NULL OR (cd.num[s.slot] IS NOT NULL "
    "AND cd.den[s.slot] IS NOT NULL)) AS used, "
    "sum(cd.val[s.slot]) AS sum_val, avg(cd.val[s.slot]) AS avg_val, max(cd.val[s.slot]) AS max_val, "
    "min(cd.val[s.slot]) AS min_val, sum(cd.num[s.slot]) AS sum_num, sum(cd.den[s.slot]) AS sum_den, "
    "sum(cd.val[s.slot] * cd.val[s.weight_slot]) / nullif(sum(cd.val[s.weight_slot]) "
    "FILTER (WHERE cd.val[s.slot] IS NOT NULL), 0) AS weighted "
    "FROM unnest(:days, :starts) AS p(day, start) "
    "JOIN kpi.cell_day cd ON cd.workspace_id = core.current_workspace() AND cd.period_start = p.start "
    "JOIN net.group_member g ON g.workspace_id = cd.workspace_id AND g.cell_id = cd.cell_id "
    "JOIN kpi.definition s ON s.workspace_id = cd.workspace_id "
    "AND (CAST(:slot AS smallint) IS NULL OR s.slot = :slot) "
    "GROUP BY g.group_id, p.day, s.slot, s.agg, s.weight_slot"
).bindparams(
    bindparam("days", type_=ARRAY(Date())), bindparam("starts", type_=ARRAY(DateTime(timezone=True)))
)
MEMBERS = text(
    "SELECT group_id, count(*) AS members FROM net.group_member "
    "WHERE workspace_id = core.current_workspace() GROUP BY group_id"
)
SIZE = text("SELECT COALESCE(max(slot), 0) FROM kpi.definition WHERE workspace_id = core.current_workspace()")
KNOWN_DAYS = text("SELECT DISTINCT day FROM kpi.group_day WHERE workspace_id = core.current_workspace()")
UPSERT = text(
    "INSERT INTO kpi.group_day (workspace_id, group_id, day, val, num, den, cells_total, cells_used) "
    "SELECT core.current_workspace(), v.grp, v.day, CAST(v.val AS real[]), CAST(v.num AS real[]), "
    "CAST(v.den AS real[]), v.total, CAST(v.used AS integer[]) "
    "FROM unnest(:groups, :days, :vals, :nums, :dens, :totals, :useds) "
    "AS v(grp, day, val, num, den, total, used) "
    "ON CONFLICT (workspace_id, group_id, day) DO UPDATE SET "
    "val = kpi.merge_slots(group_day.val, EXCLUDED.val, :slots), "
    "num = kpi.merge_slots(group_day.num, EXCLUDED.num, :slots), "
    "den = kpi.merge_slots(group_day.den, EXCLUDED.den, :slots), "
    "cells_total = EXCLUDED.cells_total, "
    "cells_used = kpi.merge_slots(group_day.cells_used, EXCLUDED.cells_used, :slots), computed_at = now()"
).bindparams(
    bindparam("groups", type_=ARRAY(Uuid())),
    bindparam("days", type_=ARRAY(Date())),
    bindparam("vals", type_=ARRAY(Text())),
    bindparam("nums", type_=ARRAY(Text())),
    bindparam("dens", type_=ARRAY(Text())),
    bindparam("totals", type_=ARRAY(Integer())),
    bindparam("useds", type_=ARRAY(Text())),
    bindparam("slots", type_=ARRAY(SmallInteger())),
)


async def aggregates(
    session: AsyncSession, stamps: dict[date, datetime], slot: int | None
) -> list[dict[str, object]]:
    values = {"days": list(stamps), "starts": list(stamps.values()), "slot": slot}
    return [dict(row._mapping) for row in await session.execute(ROLL, values)]


async def member_counts(session: AsyncSession) -> dict[object, int]:
    return {row.group_id: int(row.members) for row in await session.execute(MEMBERS)}


async def slot_count(session: AsyncSession) -> int:
    return int(await session.scalar(SIZE) or 0)


async def group_days(session: AsyncSession) -> list[date]:
    return sorted(await session.scalars(KNOWN_DAYS))


async def upsert(session: AsyncSession, rows: Mapping[str, Sequence[object]], slots: Sequence[int]) -> None:
    if rows["groups"]:
        await session.execute(UPSERT, {**rows, "slots": list(slots)})


# The queries behind the group roll-up: per group, day and KPI aggregates, group sizes and the upsert.
