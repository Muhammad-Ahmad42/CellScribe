import asyncio
from collections import defaultdict
from datetime import date, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.intake.service import FileOutcome, audit_file_settled, settle_file
from cellscribe.modules.normalisation import handover, health, health_repository, repository, write_repository
from cellscribe.modules.normalisation.health import Tally
from cellscribe.modules.normalisation.write import Plan, stamp_days


class AlreadySettledError(Exception):
    pass


async def earlier_cells(
    session: AsyncSession, plan: Plan, stamps: dict[int, datetime]
) -> dict[int, set[int]]:
    first = plan.staged.first_day
    if first is None:
        return {}
    ordinals = range(first.toordinal() - health.WINDOW_DAYS, first.toordinal())
    window = await stamp_days(session, ordinals)
    low, high = min(window.values()), max(stamps.values())
    found = await health_repository.prior_cells(
        session, plan.start.source_id, plan.start.load_id, (low, high)
    )
    by_stamp = {stamp: ordinal for ordinal, stamp in {**window, **stamps}.items()}
    earlier: dict[int, set[int]] = defaultdict(set)
    for stamp, cell in found:
        if stamp in by_stamp:
            earlier[by_stamp[stamp]].add(cell)
    return earlier


def load_parts(parts: dict[int, dict[str, int]], plan: Plan) -> dict[str, object]:
    alarm = plan.layout.alarm
    return {
        "formula": "usable_over_expected",
        "alarm": None if alarm is None else {"slot": alarm[0], "level": alarm[1]},
        "days": {health.day_key(day): each for day, each in sorted(parts.items())},
    }


def counts_for(plan: Plan, parts: dict[int, dict[str, int]]) -> repository.LoadCounts:
    staged = plan.staged
    return repository.LoadCounts(
        rows_read=staged.rows_read,
        rows_loaded=len(staged),
        rejected=0,
        expected=max((each["expected"] for each in parts.values()), default=None),
        reported=len(staged.cells),
        score=health.combined(parts),
        parts=load_parts(parts, plan),
        slots=plan.layout.slots,
        slash_zero=staged.slash_zero,
        nil=staged.nil,
        unmapped=staged.columns_unmapped,
        first=staged.first_day,
        last=staged.last_day,
        map_version=plan.column_map.version,
    )


async def finish_load(session: AsyncSession, plan: Plan, tally: Tally, stamps: dict[int, datetime]) -> None:
    earlier = await earlier_cells(session, plan, stamps)
    parts = await asyncio.to_thread(health.day_parts, tally, earlier)
    counts = counts_for(plan, parts)
    start = plan.start
    await repository.write_counts(session, start.load_id, counts)
    for day, each in parts.items():
        await health_repository.write_source_health(
            session,
            start.source_id,
            date.fromordinal(day),
            health.score(each["usable"], each["expected"]),
            each,
        )
    await write_repository.supersede(session, start.load_id, start.replaces_load_id)
    outcome = FileOutcome("loaded", first_day=plan.staged.first_day, last_day=plan.staged.last_day)
    if await settle_file(session, start.file_id, outcome) is None:
        raise AlreadySettledError
    await handover.loaded(session, start.load_id, [date.fromordinal(day) for day in sorted(parts)])
    await audit_file_settled(session, start.file_id, "loaded")


# Scores a written file, supersedes older loads, settles the file and its load and hands the day on.
