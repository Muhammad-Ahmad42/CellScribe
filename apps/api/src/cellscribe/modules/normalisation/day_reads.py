from datetime import UTC, date, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.intake.service import file_expectations
from cellscribe.modules.normalisation import day_marks, day_repository, health_repository, read_repository
from cellscribe.modules.normalisation.cursors import decode_day, encode_day
from cellscribe.modules.normalisation.day_repository import DayRow
from cellscribe.modules.normalisation.day_schemas import LoadDay, LoadDayPage, LoadPage, LoadSummary
from cellscribe.modules.normalisation.health_repository import DayScore
from cellscribe.modules.normalisation.load_files import day_score
from cellscribe.modules.normalisation.load_runs import RunFound, load_run, run_ref, runs_for_loads
from cellscribe.modules.normalisation.read_parts import stamps_for, withheld


async def page_facts(
    session: AsyncSession, rows: list[DayRow]
) -> tuple[dict[date, tuple[int, int | None]], dict[date, DayScore]]:
    if not rows:
        return {}, {}
    days = [each.day for each in rows]
    stamps: dict[date, datetime] = {}
    for day in days:
        stamps.update(await stamps_for(session, day, day))
    return await read_repository.cells_by_day(session, stamps), await health_repository.day_scores(
        session, days
    )


def next_cursor(found: list[DayRow], limit: int) -> str | None:
    return encode_day(found[limit - 1].day) if len(found) > limit else None


async def summary(
    session: AsyncSession, each: DayRow, cells: int, score: DayScore | None, run: RunFound | None
) -> LoadSummary:
    items = await file_expectations(session, each.day)
    return LoadSummary.model_validate(
        {
            "id": each.load_id,
            "day": each.day,
            "state": each.state,
            "arrived_at": each.arrived_at,
            "file_count": each.file_count,
            "cell_count": cells,
            "health_score": None if score is None else day_score({each.day: score}),
            "run": load_run(run),
            "partial": day_marks.partial_mark(items, each.load_id),
            "stale": None,
        }
    )


async def list_loads(context: WorkspaceContext, cursor: str | None, limit: int) -> LoadPage:
    now = datetime.now(UTC)
    async with context.transaction() as session:
        found = await day_repository.day_rows(session, decode_day(cursor), limit + 1, True)
        shown = found[:limit]
        cells, scores = await page_facts(session, shown)
        runs = await runs_for_loads(session, [each.load_id for each in shown])
        hours = (await read_repository.settings(session))[1]
        last = await read_repository.last_file_at(session)
        today = await file_expectations(session, now.date())
        data = [
            await summary(
                session, each, cells.get(each.day, (0, None))[0], scores.get(each.day), runs.get(each.load_id)
            )
            for each in shown
        ]
    if data and cursor is None:
        data[0] = data[0].model_copy(update={"stale": day_marks.stale_mark(last, today, hours, now)})
    return LoadPage(data=data, next_cursor=next_cursor(found, limit), checked_at=now)


async def list_load_days(context: WorkspaceContext, cursor: str | None, limit: int) -> LoadDayPage:
    async with context.transaction() as session:
        found = await day_repository.day_rows(session, decode_day(cursor), limit + 1, False)
        shown = found[:limit]
        cells, scores = await page_facts(session, shown)
        runs = await runs_for_loads(session, [each.load_id for each in shown])
    data = [
        LoadDay(
            day=each.day,
            file_count=each.file_count,
            cells_reported=cells.get(each.day, (0, None))[0],
            cells_expected=cells.get(each.day, (0, None))[1],
            health_score=day_score({each.day: scores[each.day]}) if each.day in scores else None,
            run=run_ref(runs.get(each.load_id)),
        )
        for each in shown
    ]
    allowed, held = withheld(
        context, [("start", Capability.ANALYSES_RUN), ("upload", Capability.FILES_UPLOAD)]
    )
    return LoadDayPage.model_validate(
        {
            "data": data,
            "next_cursor": next_cursor(found, limit),
            "allowed_actions": allowed,
            "withheld_actions": held,
        }
    )


# The day-keyed reads: listLoads with health, partial and stale marks, and listLoadDays.
