from collections import defaultdict
from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.modules.analysis.engine.bayes import Model, Sample, train
from cellscribe.modules.analysis.pipeline import features
from cellscribe.modules.analysis.store import jobs, model_audit
from cellscribe.modules.analysis.store import model as store

RETRAIN = "retrain"


async def enqueue_retrain(session: AsyncSession, run_id: UUID) -> int:
    return await jobs.enqueue(session, RETRAIN, {"run_id": str(run_id)}, f"{RETRAIN}:{run_id}")


async def gather(session: AsyncSession, found: list[store.Decision]) -> list[Sample]:
    codes = await features.feature_slots(session, await features.active_signatures(session))
    by_day: dict[date, set[int]] = defaultdict(set)
    for each in found:
        by_day[each.day].add(each.cell_id)
    levels = {
        day: await features.levels_on(session, day, sorted(cells), codes) for day, cells in by_day.items()
    }
    return [
        (each.cause, levels[each.day][each.cell_id])
        for each in found
        if each.cell_id in levels[each.day] and levels[each.day][each.cell_id]
    ]


async def train_now(session: AsyncSession) -> Model | None:
    found = await store.decisions(session)
    kept = await store.load(session)
    newest = max((each.at for each in found), default=None)
    if (kept is None and not found) or (kept is not None and kept.through == newest):
        return None
    model = train(await gather(session, found))
    await store.save(session, model, newest)
    await model_audit.retrained(session, model.labels, len(model.classes))
    return model


async def retrain(context: JobContext) -> None:
    async with context.transaction() as session:
        await train_now(session)


# The retrain job: read the engineers' latest decisions, count KPI levels per cause and store the model.
