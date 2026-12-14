from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import FALLBACK

HEALTH_THRESHOLD = 80
STALE_HOURS = 26.0
BASICS = text(
    "SELECT b.time_zone, b.data_health_threshold, b.stale_after_hours FROM core.current_workspace_basics() b"
)


@dataclass(frozen=True)
class Basics:
    time_zone: str
    health_threshold: int
    stale_hours: float


async def workspace_basics(session: AsyncSession) -> Basics:
    row = (await session.execute(BASICS)).first()
    if row is None:
        raise LookupError("no workspace is set for this transaction")
    threshold = row.data_health_threshold
    stale = row.stale_after_hours
    return Basics(
        time_zone=row.time_zone or FALLBACK,
        health_threshold=HEALTH_THRESHOLD if threshold is None else int(threshold),
        stale_hours=STALE_HOURS if stale is None else float(stale),
    )


# The current workspace's zone, health threshold and stale hours, readable inside jobs as well as requests.
