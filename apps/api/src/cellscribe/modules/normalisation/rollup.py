import math
from collections import defaultdict
from collections.abc import Mapping, Sequence
from datetime import date
from typing import cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.normalisation import repository, rollup_repository
from cellscribe.modules.normalisation.objects import BadPayloadError

BASELINE = "baseline"
EMPTY = "NULL"


def figure(agg: str, row: Mapping[str, object]) -> float | None:
    if agg == "sum":
        found = row["sum_val"]
    elif agg in ("mean", "availability"):
        found = row["avg_val"]
    elif agg in ("max", "min"):
        found = row[f"{agg}_val"]
    else:
        found = ratio(row)
    return float(str(found)) if found is not None and math.isfinite(float(str(found))) else None


def ratio(row: Mapping[str, object]) -> object:
    total = row["sum_den"]
    if total is not None and float(str(total)) > 0:
        return 100 * float(str(row["sum_num"])) / float(str(total))
    return row["weighted"] if row["weighted"] is not None else row["avg_val"]


def text_of(found: float | None) -> str:
    return EMPTY if found is None else repr(found)


class Series:
    def __init__(self, size: int) -> None:
        self.val = [EMPTY] * size
        self.num = [EMPTY] * size
        self.den = [EMPTY] * size
        self.used = ["0"] * size
        self.counters = False


def filled(groups: Mapping[tuple[object, date], Series]) -> dict[str, list[object]]:
    out: dict[str, list[object]] = defaultdict(list)
    for (group, day), series in groups.items():
        out["groups"].append(group)
        out["days"].append(day)
        out["vals"].append("{" + ",".join(series.val) + "}")
        out["nums"].append("{" + ",".join(series.num) + "}" if series.counters else None)
        out["dens"].append("{" + ",".join(series.den) + "}" if series.counters else None)
        out["useds"].append("{" + ",".join(series.used) + "}")
    return out


async def rollup_days(session: AsyncSession, days: Sequence[date], slot: int | None) -> None:
    stamps = {day: day_start(day, await zone_on(session, day)) for day in days}
    rows = await rollup_repository.aggregates(session, stamps, slot)
    size = await rollup_repository.slot_count(session)
    members = await rollup_repository.member_counts(session)
    groups: dict[tuple[object, date], Series] = {}
    for row in rows:
        series = groups.setdefault((row["group_id"], cast(date, row["day"])), Series(size))
        at = int(str(row["slot"])) - 1
        series.val[at] = text_of(figure(str(row["agg"]), row))
        series.used[at] = str(row["used"])
        if row["sum_den"] is not None:
            series.counters = True
            series.num[at], series.den[at] = (
                text_of(float(str(row["sum_num"]))),
                text_of(float(str(row["sum_den"]))),
            )
    out = filled(groups)
    out["totals"] = [members.get(group, 0) for group, _ in groups]
    await rollup_repository.upsert(session, out, [slot] if slot is not None else range(1, size + 1))


def _days(context: JobContext) -> list[date]:
    raw = context.payload.get("days")
    if not isinstance(raw, list):
        raise BadPayloadError
    try:
        return [date.fromisoformat(str(each)) for each in raw]
    except ValueError as error:
        raise BadPayloadError from error


async def rollup(context: JobContext) -> None:
    try:
        UUID(str(context.payload.get("load_id")))
    except ValueError as error:
        raise BadPayloadError from error
    days = _days(context)
    async with context.transaction() as session:
        await rollup_days(session, days, None)


async def map_recompute(context: JobContext) -> None:
    slot, version = context.payload.get("slot"), context.payload.get("version")
    if not isinstance(slot, int) or not isinstance(version, int):
        raise BadPayloadError
    async with context.transaction() as session:
        await rollup_days(session, await rollup_repository.group_days(session), slot)
        await repository.enqueue(session, BASELINE, {"slot": slot}, f"{BASELINE}:{slot}:{version}")


# The roll-up jobs: a loaded load's days into kpi.group_day, and a changed KPI's days again.
