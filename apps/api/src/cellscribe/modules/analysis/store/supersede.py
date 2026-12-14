from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.store.runs import touch

LATER = text(
    "SELECT id FROM analysis.run WHERE workspace_id = core.current_workspace() AND day = :day "
    "AND scope_kind = 'day' AND state IN ('done', 'superseded') AND id <> :id "
    "AND (started_at, id) > (:started, :id) ORDER BY started_at DESC, id DESC LIMIT 1"
)
EARLIER = text(
    "UPDATE analysis.run SET state = 'superseded', superseded_by = :id "
    "WHERE workspace_id = core.current_workspace() AND day = :day AND state = 'done' "
    "AND superseded_by IS NULL AND id <> :id AND (started_at, id) < (:started, :id) RETURNING id"
)
SELF = text(
    "UPDATE analysis.run SET state = 'superseded', superseded_by = :later "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)


async def later_whole_day(session: AsyncSession, run: RunRow) -> UUID | None:
    values = {"day": run.day, "id": run.id, "started": run.started_at}
    found = await session.scalar(LATER, values)
    return found if isinstance(found, UUID) else None


async def supersede_earlier(session: AsyncSession, run: RunRow) -> list[UUID]:
    values = {"day": run.day, "id": run.id, "started": run.started_at}
    ids = [row.id for row in (await session.execute(EARLIER, values)).all()]
    for each in ids:
        await touch(session, each)
    return ids


async def supersede_self(session: AsyncSession, run_id: UUID, later: UUID) -> None:
    await session.execute(SELF, {"id": run_id, "later": later})
    await touch(session, run_id)


# Supersede statements: the later whole-day run, the earlier runs it replaces, a run replaced at once.
