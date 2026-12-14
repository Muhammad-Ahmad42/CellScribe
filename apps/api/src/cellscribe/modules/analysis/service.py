from collections.abc import Sequence
from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.analysis.catalogue import causes_by_family, ensure_catalogue, rule_set_version
from cellscribe.modules.analysis.forecasts_published import (
    ForecastCount,
    ForecastRow,
    count_forecasts,
    latest_forecasts,
)
from cellscribe.modules.analysis.manager_reads import (
    DayFigures,
    RunIssue,
    day_figures,
    latest_day,
    run_issues_of_latest_day,
)
from cellscribe.modules.analysis.models import JobHealth
from cellscribe.modules.analysis.pipeline.cancel import CancelResult, cancel_run
from cellscribe.modules.analysis.pipeline.create import CreatedRun, NewRun, create_runs
from cellscribe.modules.analysis.pipeline.finish import FinishResult, finish_run
from cellscribe.modules.analysis.pipeline.note_handover import (
    IssueLine,
    NoteIssue,
    begin_notes,
    fail_notes,
    finish_note_step,
    issue_lines,
    run_exists,
    run_issues,
    start_note_step,
)
from cellscribe.modules.analysis.pipeline.retry import RetryResult, retry_run
from cellscribe.modules.analysis.results import cause_list
from cellscribe.modules.analysis.results.agent_tools import (
    CauseFact,
    CellExplained,
    CellIssueFact,
    TrendPoint,
    WorstCell,
    explain_cell,
    kpi_trend,
    rank_worst_cells,
)
from cellscribe.modules.analysis.results.detail_repository import cause_rows, issue_row
from cellscribe.modules.analysis.results.issue_schemas import CauseLabel
from cellscribe.modules.analysis.results.marks import partial_mark, stale_mark
from cellscribe.modules.analysis.schemas import RunRef, RunScope
from cellscribe.modules.analysis.store import jobs
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store.briefs import RunBrief, day_runs, get_run_brief

ACTIVE = ("done", "queued", "running")


async def job_health(session: AsyncSession, job_ids: Sequence[int]) -> dict[int, JobHealth]:
    return await jobs.job_health(session, job_ids)


async def dead_job_ids(session: AsyncSession, job_ids: Sequence[int]) -> set[int]:
    health = await jobs.job_health(session, job_ids)
    return {each.id for each in health.values() if each.state == "failed"}


def _ref(run_id: UUID, kind: str, day: date, state: str, by: UUID | None) -> RunRef:
    return RunRef.model_validate(
        {"id": run_id, "kind": kind, "day": day, "state": state, "superseded_by": by}
    )


async def day_run(session: AsyncSession, day: date) -> RunRef:
    await store.lock_day(session, day)
    runs = [each for each in await store.runs_of_day(session, day) if each.scope_kind == "day"]
    current = [each for each in runs if each.state == "done" and each.superseded_by is None]
    pending = [each for each in runs if each.state in ("queued", "running")]
    if not current and not pending:
        made = await create_runs(session, [NewRun(day, RunScope(trigger="manual"))])
        return _ref(made[0].run_id, "ad_hoc", day, "queued", None)
    found = (current or pending)[-1]
    return _ref(found.id, found.kind, found.day, found.state, found.superseded_by)


async def cause_codes(context: WorkspaceContext) -> frozenset[str]:
    page = await cause_list.list_causes(context, None, 50)
    return frozenset(cause.code for family in page.data for cause in family.causes)


__all__ = [
    "CancelResult",
    "CauseFact",
    "CauseLabel",
    "CellExplained",
    "CellIssueFact",
    "CreatedRun",
    "DayFigures",
    "FinishResult",
    "ForecastCount",
    "ForecastRow",
    "IssueLine",
    "JobHealth",
    "NewRun",
    "NoteIssue",
    "RetryResult",
    "RunBrief",
    "RunIssue",
    "RunRef",
    "RunScope",
    "TrendPoint",
    "WorstCell",
    "begin_notes",
    "cancel_run",
    "cause_codes",
    "cause_rows",
    "causes_by_family",
    "count_forecasts",
    "create_runs",
    "day_figures",
    "day_run",
    "day_runs",
    "dead_job_ids",
    "ensure_catalogue",
    "explain_cell",
    "fail_notes",
    "finish_note_step",
    "finish_run",
    "get_run_brief",
    "issue_lines",
    "issue_row",
    "job_health",
    "kpi_trend",
    "latest_day",
    "latest_forecasts",
    "partial_mark",
    "rank_worst_cells",
    "retry_run",
    "rule_set_version",
    "run_exists",
    "run_issues",
    "run_issues_of_latest_day",
    "stale_mark",
    "start_note_step",
]


# Analysis's published surface: runs (create, cancel, retry, finish), dead jobs, the catalogue, agent tools.
