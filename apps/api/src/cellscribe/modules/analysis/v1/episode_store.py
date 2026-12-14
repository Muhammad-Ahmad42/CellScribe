from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

EPISODE = text(
    "SELECT g.id, g.run_id, g.name, g.severity, g.started_on, g.ended_on, g.cell_count, g.site_count, "
    "g.family, g.confidence_pct, g.cause_code, r.kind AS run_kind, r.day AS run_day, "
    "r.state AS run_state, r.superseded_by FROM analysis.episode_group g JOIN analysis.run r "
    "ON r.workspace_id = g.workspace_id AND r.id = g.run_id "
    "WHERE g.workspace_id = core.current_workspace() AND g.id = :id"
)
MEMBERS = (
    "SELECT i.id, i.cell_id, i.slot, i.day, i.value, i.baseline, i.band_low, i.band_high, i.impact, "
    "i.severity, i.failed, i.users, i.not_enough_data FROM analysis.issue i "
    "WHERE i.workspace_id = core.current_workspace() AND i.group_id = :id ORDER BY i.impact DESC, i.id"
)
TOTAL = text(
    "SELECT count(*) FROM analysis.issue WHERE workspace_id = core.current_workspace() AND group_id = :id"
)
ALL_MEMBERS = text(MEMBERS)
PAGE_MEMBERS = text(MEMBERS + " LIMIT :lim OFFSET :off")


async def episode_row(session: AsyncSession, episode_id: UUID) -> RowMapping | None:
    return (await session.execute(EPISODE, {"id": episode_id})).mappings().first()


async def members(session: AsyncSession, episode_id: UUID) -> Sequence[RowMapping]:
    return (await session.execute(ALL_MEMBERS, {"id": episode_id})).mappings().all()


async def member_total(session: AsyncSession, episode_id: UUID) -> int:
    found = await session.scalar(TOTAL, {"id": episode_id})
    return int(found or 0)


async def member_page(
    session: AsyncSession, episode_id: UUID, offset: int, limit: int
) -> Sequence[RowMapping]:
    values = {"id": episode_id, "off": offset, "lim": limit}
    return (await session.execute(PAGE_MEMBERS, values)).mappings().all()


# The queries behind the episode views: the group with its run, and its member issues by impact.
