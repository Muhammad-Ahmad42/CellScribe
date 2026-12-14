import secrets
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.modules.analysis.results.names import lookups_for
from cellscribe.modules.analysis.schemas import LATER_STEPS, LIVE_STATES, StepKey
from cellscribe.modules.analysis.store import jobs, steps
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store.audit import audit_run
from cellscribe.modules.analysis.texts import attempts_exhausted_text

NOTES = "notes"
RUN_ISSUES = text(
    "SELECT id, severity, not_enough_data FROM analysis.issue "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run ORDER BY rank, id"
)
ISSUE_LINES = text(
    "SELECT i.id, i.run_id, i.cell_id, i.slot, i.severity, (r.superseded_by IS NOT NULL "
    "OR r.state = 'superseded') AS superseded, COALESCE((SELECT array_agg(c.code ORDER BY c.rank) "
    "FROM analysis.cause c WHERE c.workspace_id = i.workspace_id AND c.issue_id = i.id), '{}') AS causes "
    "FROM analysis.issue i JOIN analysis.run r ON r.workspace_id = i.workspace_id AND r.id = i.run_id "
    "WHERE i.workspace_id = core.current_workspace() AND i.id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))


@dataclass(frozen=True)
class NoteIssue:
    id: UUID
    severity: str
    not_enough_data: bool


@dataclass(frozen=True)
class IssueLine:
    id: UUID
    run_id: UUID
    cell_name: str
    kpi_name: str
    severity: str
    superseded: bool
    cause_codes: tuple[str, ...]


async def enqueue_notes(session: AsyncSession, run_id: UUID) -> int:
    job = await jobs.enqueue(session, NOTES, {"run_id": str(run_id)}, f"{NOTES}:{run_id}")
    await store.set_job(session, run_id, job)
    await audit_run(session, "run.notes_queued", run_id, {"job_id": job})
    return job


async def run_exists(session: AsyncSession, run_id: UUID) -> bool:
    return await store.get_run(session, run_id) is not None


async def begin_notes(session: AsyncSession, run_id: UUID) -> bool:
    run = await store.get_run(session, run_id, lock=True)
    if run is None or run.state not in LIVE_STATES:
        return False
    if run.state == "stopping":
        await steps.mark_steps(session, run_id, LATER_STEPS, "not_run", all_of=True)
        await store.set_state(session, run_id, "cancelled")
        await audit_run(session, "run.cancelled", run_id, {"day": run.day.isoformat(), "at": "notes"})
        return False
    if run.state == "queued":
        await store.set_state(session, run_id, "running")
    return True


async def run_issues(session: AsyncSession, run_id: UUID) -> list[NoteIssue]:
    rows = (await session.execute(RUN_ISSUES, {"run": run_id})).all()
    return [NoteIssue(row.id, str(row.severity), bool(row.not_enough_data)) for row in rows]


async def issue_lines(session: AsyncSession, issue_ids: Sequence[UUID]) -> dict[UUID, IssueLine]:
    rows = (await session.execute(ISSUE_LINES, {"ids": list(issue_ids)})).all()
    look = await lookups_for(session, [int(row.cell_id) for row in rows])
    found: dict[UUID, IssueLine] = {}
    for row in rows:
        kpi, cell = look.kpis.get(row.slot), look.cells.get(row.cell_id)
        found[row.id] = IssueLine(
            row.id,
            row.run_id,
            cell.name if cell else str(row.cell_id),
            kpi.name if kpi else str(row.slot),
            str(row.severity),
            bool(row.superseded),
            tuple(row.causes),
        )
    return found


async def start_note_step(session: AsyncSession, run_id: UUID, key: StepKey) -> None:
    await steps.start_step(session, run_id, key)


async def finish_note_step(
    session: AsyncSession,
    run_id: UUID,
    key: StepKey,
    figure: Mapping[str, object],
    warnings: Sequence[Mapping[str, object]] = (),
) -> None:
    await steps.finish_step(session, run_id, key, figure, warnings)


async def fail_notes(session: AsyncSession, run_id: UUID, job_id: int, key: StepKey) -> bool:
    health = (await jobs.job_health(session, [job_id])).get(job_id)
    run = await store.get_run(session, run_id, lock=True)
    if health is None or health.attempts < health.max_attempts or run is None:
        return False
    if run.state not in LIVE_STATES:
        return False
    failure = {
        "code": "attempts_exhausted",
        "text": attempts_exhausted_text(health.attempts),
        "file_name": None,
        "load_id": None,
        "rows_rejected": None,
        "attempts": health.attempts,
        "trace_id": secrets.token_hex(16),
    }
    await steps.fail_step(session, run_id, key, failure)
    await steps.mark_steps(session, run_id, [each for each in LATER_STEPS if each != key], "not_run")
    await store.set_state(session, run_id, "failed", key)
    await audit_run(session, "run.failed", run_id, {"code": "attempts_exhausted", "step": key})
    return True


# The notes hand-over: queue the notes job, resume the run, read its issues, write its two steps, fail it.
