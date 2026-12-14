from collections.abc import Sequence
from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.models import IssueRow
from cellscribe.modules.analysis.store import episodes


async def link_episodes(
    session: AsyncSession, day: date, rows: Sequence[IssueRow], higher_better: dict[int, bool]
) -> dict[UUID, UUID]:
    cells = sorted({each.cell_id for each in rows})
    previous = await episodes.previous_links(session, day, cells)
    today = await episodes.started_today(session, day, cells)
    linked: dict[UUID, UUID] = {}
    for each in rows:
        key = (each.cell_id, each.slot)
        episode = previous.get(key) or today.get(key)
        if episode is None:
            episode = await episodes.new_episode(session, each.cell_id, each.slot, day, each.value or 0.0)
        elif each.value is not None:
            await episodes.touch_worst(session, episode, each.value, higher_better[each.slot])
        linked[each.id] = episode
    return linked


def episode_days(day: date, started_on: date) -> int:
    return (day - started_on).days + 1


# Linking each issue to the episode of the day before, or to a new one that starts on the run's day.
