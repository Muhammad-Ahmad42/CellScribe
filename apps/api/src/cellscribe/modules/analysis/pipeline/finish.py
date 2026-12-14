from dataclasses import dataclass, field
from datetime import timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.schemas import RunState
from cellscribe.modules.analysis.store import episodes, issues, jobs, supersede
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store.audit import audit_run

NOTIFY = "notify"


@dataclass(frozen=True)
class FinishResult:
    state: RunState
    superseded: list[UUID] = field(default_factory=list)


async def _settle(session: AsyncSession, run_id: UUID) -> FinishResult:
    run = await store.get_run(session, run_id)
    if run is None:
        raise ProblemError(NOT_FOUND)
    later = await supersede.later_whole_day(session, run)
    if later is not None:
        await supersede.supersede_self(session, run_id, later)
        return FinishResult("superseded")
    if not run.scope.whole_day:
        return FinishResult("done")
    older = await supersede.supersede_earlier(session, run)
    await episodes.close_episodes(session, run.day - timedelta(days=1))
    return FinishResult("done", older)


async def finish_run(session: AsyncSession, run_id: UUID) -> FinishResult:
    first = await store.get_run(session, run_id)
    if first is None:
        raise ProblemError(NOT_FOUND)
    await store.lock_day(session, first.day)
    run = await store.get_run(session, run_id, lock=True)
    if run is None or run.state != "running":
        return FinishResult(first.state)
    await store.set_state(session, run_id, "done")
    result = await _settle(session, run_id)
    if await issues.count_issues(session, run_id):
        await append_event(session, OutboxEvent(EventType.ISSUE_CREATED, "run", str(run_id)))
    if result.state == "done":
        await jobs.enqueue(session, NOTIFY, {"run_id": str(run_id)}, f"{NOTIFY}:run:{run_id}")
    await audit_run(session, "run.finished", run_id, {"state": result.state, "day": run.day.isoformat()})
    for each in result.superseded:
        await audit_run(session, "run.superseded", each, {"by": str(run_id)})
    if result.state == "superseded":
        await audit_run(session, "run.superseded", run_id, {"at_once": True})
    return result


# Finishing a run: done, replaced at once by a later whole-day run, or replacing the day's earlier runs.
