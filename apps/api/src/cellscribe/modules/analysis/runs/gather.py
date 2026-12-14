from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis import service
from cellscribe.modules.analysis.models import JobHealth, RunRow
from cellscribe.modules.analysis.runs import repository
from cellscribe.modules.analysis.runs.repository import StepFact
from cellscribe.modules.analysis.runs.schemas import MissingReason, SeverityCounts
from cellscribe.modules.analysis.runs.texts import (
    NOT_RANKED_YET,
    NOT_SCORED_YET,
    SCORE_FILE_UNREADABLE,
    STOPPED_BEFORE_RANKING,
)
from cellscribe.modules.analysis.schemas import LIVE_STATES, RunState
from cellscribe.modules.analysis.store import runs as store


@dataclass(frozen=True)
class Gathered:
    counts: dict[UUID, dict[str, int]]
    facts: dict[UUID, dict[str, StepFact]]
    started: dict[UUID, datetime]
    loads: dict[UUID, list[UUID]]
    dead: dict[UUID, JobHealth]


async def dead_jobs(session: AsyncSession, rows: Sequence[RunRow]) -> dict[UUID, JobHealth]:
    live = {each.job_id: each.id for each in rows if each.state in LIVE_STATES and each.job_id is not None}
    health = await service.job_health(session, list(live))
    return {live[job]: found for job, found in health.items() if found.state == "failed"}


async def gather(session: AsyncSession, rows: Sequence[RunRow]) -> Gathered:
    ids = [each.id for each in rows]
    newer = [each.superseded_by for each in rows if each.superseded_by is not None]
    return Gathered(
        counts=await repository.severity_counts(session, ids),
        facts=await repository.step_facts(session, ids),
        started=await repository.started_at_of(session, newer),
        loads=await store.loads_of(session, ids),
        dead=await dead_jobs(session, rows),
    )


def state_of(row: RunRow, found: Gathered) -> RunState:
    return "failed" if row.id in found.dead else row.state


def counts_of(row: RunRow, found: Gathered) -> SeverityCounts:
    have = found.counts.get(row.id, {})
    critical, major, minor = (have.get(each, 0) for each in ("critical", "major", "minor"))
    return SeverityCounts(all=critical + major + minor, critical=critical, major=major, minor=minor)


def ranked(row: RunRow, found: Gathered) -> bool:
    step = found.facts.get(row.id, {}).get("rank_impact")
    return step is not None and step.state == "done" and row.state != "cancelled"


def unreadable(row: RunRow, found: Gathered) -> bool:
    return any(
        each.failure is not None and each.failure.get("code") == "file_unreadable"
        for each in found.facts.get(row.id, {}).values()
    )


def health_missing(row: RunRow, found: Gathered) -> MissingReason | None:
    if row.health_score is not None:
        return None
    if unreadable(row, found):
        return MissingReason(code="file_unreadable", text=SCORE_FILE_UNREADABLE)
    return MissingReason(code="not_scored_yet", text=NOT_SCORED_YET)


def issues_view(row: RunRow, found: Gathered) -> tuple[SeverityCounts | None, MissingReason | None]:
    if ranked(row, found):
        return counts_of(row, found), None
    if state_of(row, found) in ("failed", "cancelled"):
        return None, MissingReason(code="stopped_before_ranking", text=STOPPED_BEFORE_RANKING)
    return None, MissingReason(code="not_ranked_yet", text=NOT_RANKED_YET)


# What a read gathers for a set of runs in a few queries: counts, step facts, newer runs, loads and dead jobs.
