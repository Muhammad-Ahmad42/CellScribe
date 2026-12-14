import json
from collections.abc import Mapping, Sequence
from dataclasses import asdict
from datetime import date
from typing import cast
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis.engine.causes import CauseCandidate
from cellscribe.modules.analysis.engine.compare import Candidate
from cellscribe.modules.analysis.models import CauseRow, IssueRow
from cellscribe.modules.analysis.schemas import Severity

DELETE_CAUSES = text(
    "DELETE FROM analysis.cause WHERE workspace_id = core.current_workspace() AND issue_id IN "
    "(SELECT id FROM analysis.issue WHERE workspace_id = core.current_workspace() AND run_id = :run)"
)
DETACH_EPISODES = text(
    "UPDATE analysis.episode SET group_id = NULL WHERE workspace_id = core.current_workspace() "
    "AND group_id IN (SELECT id FROM analysis.episode_group WHERE workspace_id = core.current_workspace() "
    "AND run_id = :run)"
)
DETACH_ISSUES = text(
    "UPDATE analysis.issue SET group_id = NULL "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run"
)
DELETE_ISSUES = text(
    "DELETE FROM analysis.issue WHERE workspace_id = core.current_workspace() AND run_id = :run"
)
DELETE_GROUPS = text(
    "DELETE FROM analysis.episode_group WHERE workspace_id = core.current_workspace() AND run_id = :run"
)
DELETE_ORPHANS = text(
    "DELETE FROM analysis.episode e WHERE e.workspace_id = core.current_workspace() AND e.started_on = :day "
    "AND NOT EXISTS (SELECT 1 FROM analysis.issue i WHERE i.workspace_id = e.workspace_id "
    "AND i.episode_id = e.id)"
)
INSERT = text(
    "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, value, baseline, impact, "
    "rank, "
    "severity, band_low, band_high, baseline_days, gap, failed, failed_missing, attempts, attempts_missing, "
    "users, users_missing, severity_reason, not_enough_data) VALUES (:id, core.current_workspace(), :run, "
    ":cell_id, :slot, :day, :value, :median, :impact, :rank, :severity, :band_low, :band_high, :days_used, "
    ":gap, :failed, :failed_missing, :attempts, :attempts_missing, :users, :users_missing, "
    ":severity_reason, :not_enough_data)"
)
ISSUES = text(
    "SELECT id, cell_id, slot, value, baseline, band_low, band_high, gap, impact, rank, severity, "
    "severity_reason, not_enough_data, episode_id, group_id FROM analysis.issue "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run ORDER BY rank, id"
)
UPDATE = text(
    "UPDATE analysis.issue SET rank = :rank, severity = :severity, severity_reason = :reason, "
    "episode_id = :episode, group_id = :group, lowest_in_days = :lowest "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
INSERT_CAUSE = text(
    "INSERT INTO analysis.cause (id, workspace_id, issue_id, rank, family, code, probability, evidence, "
    "signature_id) VALUES (:id, core.current_workspace(), :issue, :rank, :family, :code, :probability, "
    "CAST(:evidence AS jsonb), :signature)"
)
CAUSES = text(
    "SELECT c.issue_id, c.rank, c.family, c.code, c.probability, c.signature_id FROM analysis.cause c "
    "JOIN analysis.issue i ON i.workspace_id = c.workspace_id AND i.id = c.issue_id "
    "WHERE c.workspace_id = core.current_workspace() AND i.run_id = :run ORDER BY c.issue_id, c.rank"
)
TRIM = text(
    "DELETE FROM analysis.cause c USING analysis.issue i WHERE c.workspace_id = core.current_workspace() "
    "AND i.workspace_id = c.workspace_id AND i.id = c.issue_id AND i.run_id = :run AND c.rank > :kept"
)
CLEAR_CAUSES = text(
    "DELETE FROM analysis.cause c USING analysis.issue i WHERE c.workspace_id = core.current_workspace() "
    "AND i.workspace_id = c.workspace_id AND i.id = c.issue_id AND i.run_id = :run"
)
COUNT = text(
    "SELECT count(*) FROM analysis.issue WHERE workspace_id = core.current_workspace() AND run_id = :run"
)


async def reset_groups(session: AsyncSession, run_id: UUID) -> None:
    await session.execute(DETACH_EPISODES, {"run": run_id})
    await session.execute(DETACH_ISSUES, {"run": run_id})
    await session.execute(DELETE_GROUPS, {"run": run_id})


async def clear_results(session: AsyncSession, run_id: UUID, day: date) -> None:
    await session.execute(DELETE_CAUSES, {"run": run_id})
    await session.execute(DETACH_EPISODES, {"run": run_id})
    await session.execute(DELETE_ISSUES, {"run": run_id})
    await session.execute(DELETE_ORPHANS, {"day": day})
    await session.execute(DELETE_GROUPS, {"run": run_id})


async def insert_issues(session: AsyncSession, run_id: UUID, day: date, items: Sequence[Candidate]) -> None:
    rows = []
    for each in items:
        flat = {**asdict(each), **asdict(each.counts)}
        rows.append({**flat, "id": uuid7(), "run": run_id, "day": day})
    if rows:
        await session.execute(INSERT, rows)


async def issues_of(session: AsyncSession, run_id: UUID) -> list[IssueRow]:
    rows = (await session.execute(ISSUES, {"run": run_id})).all()
    return [IssueRow(**{**row._asdict(), "severity": cast(Severity, row.severity)}) for row in rows]


async def update_issues(session: AsyncSession, rows: Sequence[Mapping[str, object]]) -> None:
    if rows:
        await session.execute(UPDATE, list(rows))


async def count_issues(session: AsyncSession, run_id: UUID) -> int:
    return int(await session.scalar(COUNT, {"run": run_id}) or 0)


async def replace_causes(
    session: AsyncSession, run_id: UUID, found: Mapping[UUID, Sequence[CauseCandidate]]
) -> None:
    await session.execute(CLEAR_CAUSES, {"run": run_id})
    rows = [
        {
            "id": uuid7(),
            "issue": issue,
            "rank": place,
            "family": each.family,
            "code": each.code,
            "probability": each.probability,
            "evidence": json.dumps(each.evidence),
            "signature": each.signature_id,
        }
        for issue, items in found.items()
        for place, each in enumerate(items, start=1)
    ]
    if rows:
        await session.execute(INSERT_CAUSE, rows)


async def causes_of(session: AsyncSession, run_id: UUID) -> list[CauseRow]:
    return [CauseRow(**row._asdict()) for row in (await session.execute(CAUSES, {"run": run_id})).all()]


async def trim_causes(session: AsyncSession, run_id: UUID, kept: int) -> None:
    await session.execute(TRIM, {"run": run_id, "kept": kept})


# Issue rows: written by the compare step, ranked, linked to episodes and groups, with their causes.
