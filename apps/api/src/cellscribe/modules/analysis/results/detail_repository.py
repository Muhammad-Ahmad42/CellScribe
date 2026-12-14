from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

ISSUE = text(
    "SELECT i.*, r.kind AS run_kind, r.state AS run_state, r.superseded_by AS run_superseded, "
    "ep.started_on AS ep_start, g.name AS group_name, g.family AS group_family, g.site_count AS "
    "group_sites, "
    "g.cell_count AS group_cells, (ep.id IS NOT NULL AND (ep.started_on < i.day "
    "OR COALESCE(ep.ended_on, ep.started_on) > ep.started_on)) AS ep_long "
    "FROM analysis.issue i JOIN analysis.run r ON r.workspace_id = i.workspace_id AND r.id = i.run_id "
    "LEFT JOIN analysis.episode ep ON ep.workspace_id = i.workspace_id AND ep.id = i.episode_id "
    "LEFT JOIN analysis.episode_group g ON g.workspace_id = i.workspace_id AND g.id = i.group_id "
    "WHERE i.workspace_id = core.current_workspace() AND i.id = :id"
)
CAUSES = text(
    "SELECT rank, family, code, probability, evidence, signature_id FROM analysis.cause "
    "WHERE workspace_id = core.current_workspace() AND issue_id = :id ORDER BY rank"
)
RUN_LOAD = text(
    "SELECT load_id FROM analysis.run_load WHERE workspace_id = core.current_workspace() AND run_id "
    "= :run ORDER BY load_id LIMIT 1"
)


async def issue_row(session: AsyncSession, issue_id: UUID) -> RowMapping | None:
    return (await session.execute(ISSUE, {"id": issue_id})).mappings().first()


async def cause_rows(session: AsyncSession, issue_id: UUID) -> Sequence[RowMapping]:
    return (await session.execute(CAUSES, {"id": issue_id})).mappings().all()


async def run_load(session: AsyncSession, run_id: UUID) -> UUID | None:
    found = await session.scalar(RUN_LOAD, {"run": run_id})
    return found if isinstance(found, UUID) else None


# The queries behind getIssue: the issue with its run, episode and group, its causes and its run's load.
