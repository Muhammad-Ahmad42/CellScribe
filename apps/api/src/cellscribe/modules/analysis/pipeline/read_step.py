from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store import steps
from cellscribe.modules.intake.service import loads_for_days


class NoLoadError(Exception):
    pass


async def read_files(session: AsyncSession, run: RunRow) -> None:
    loads = await loads_for_days(session, run.day, run.day)
    if not loads:
        raise NoLoadError
    await store.add_loads(session, run.id, [each.load_id for each in loads])
    scores = [each.health_score for each in loads if each.health_score is not None]
    health = round(sum(scores) / len(scores)) if scores else None
    at = max((each.finished_at for each in loads if each.finished_at), default=datetime.now(UTC))
    await steps.done_by_load(session, run.id, "read_files", at, None)
    figure = None if health is None else {"value": health, "of": 100, "unit": "points"}
    await steps.done_by_load(session, run.id, "check_data_health", at, figure)
    await store.set_health(session, run.id, health)
    await store.touch(session, run.id)


# The read_files and check_data_health steps, done by the load: the day's loaded files and their health.
