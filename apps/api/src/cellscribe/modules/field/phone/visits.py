from dataclasses import dataclass
from datetime import datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.device import DeviceMember
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.workspace_basics import workspace_basics
from cellscribe.modules.field.phone import cursors, visit_queries
from cellscribe.modules.field.phone.access import checked
from cellscribe.modules.field.phone.schemas_visit import VisitCounts, VisitOut, VisitPageOut
from cellscribe.modules.field.phone.visit_build import Parts, visit_of
from cellscribe.modules.field.phone.visit_queries import Row

KEEP_DONE = timedelta(days=7)
DEFAULT_LIMIT = 50
STATES = ("not_assigned", "assigned", "in_progress", "done")


@dataclass(frozen=True)
class Listing:
    counts: list[Row]
    removed: list[Row]
    started: datetime
    more: bool


async def read_parts(session: AsyncSession, found: list[Row]) -> Parts:
    ids = [row["id"] for row in found]
    cells = sorted({cell for row in found for cell in row["cell_ids"]})
    changes = [row["change_id"] for row in found if row["change_id"]]
    people = await visit_queries.rows(session, visit_queries.NAMES, {})
    parts = Parts(
        {row["user_id"]: str(row["display_name"]) for row in people},
        {row["id"]: row for row in await visit_queries.by_ids(session, visit_queries.CELLS, cells)},
        {row["id"]: row for row in await visit_queries.by_ids(session, visit_queries.CHANGES, changes)},
    )
    for row in await visit_queries.by_ids(session, visit_queries.SESSIONS, ids):
        parts.sessions.setdefault(row["visit_id"], []).append(row)
    for row in await visit_queries.by_ids(session, visit_queries.POINTS, ids):
        parts.points.setdefault(row["visit_id"], []).append(row)
    return parts


async def zone_of(session: AsyncSession) -> ZoneInfo:
    return ZoneInfo((await workspace_basics(session)).time_zone)


def page_values(base: dict[str, object], size: int, start: cursors.PageCursor | None) -> dict[str, object]:
    return {
        **base,
        "limit": size + 1,
        "cur_due": start.due if start else None,
        "cur_id": start.visit_id if start else None,
    }


async def list_assigned(
    member: DeviceMember, workspace_id: UUID, since: str | None, cursor: str | None, limit: int | None
) -> VisitPageOut:
    checked(member, workspace_id, Capability.VISITS_READ)
    after = cursors.read_sync_cursor(since) if since else None
    start = cursors.read_page_cursor(cursor) if cursor else None
    size = limit or DEFAULT_LIMIT
    me = member.caller.user_id
    async with member.caller.transaction() as session:
        started = await visit_queries.server_now(session)
        base = visit_queries.window(me, after, started - KEEP_DONE)
        found = await visit_queries.rows(session, visit_queries.PAGE, page_values(base, size, start))
        counts = await visit_queries.rows(session, visit_queries.COUNTS, base)
        gone = {"since": after, "me": me}
        removed = await visit_queries.rows(session, visit_queries.REMOVED, gone) if after else []
        shown = found[:size]
        parts = await read_parts(session, shown)
        zone = await zone_of(session)
    listing = Listing(counts, removed, started, len(found) > size)
    return page_of(member, shown, parts, zone, listing)


def page_of(
    member: DeviceMember, shown: list[Row], parts: Parts, zone: ZoneInfo, listing: Listing
) -> VisitPageOut:
    by_state = {row["state"]: int(row["n"]) for row in listing.counts}
    total = sum(by_state.values())
    last = shown[-1] if shown else None
    more = listing.more and last is not None
    return VisitPageOut(
        data=[visit_of(row, parts, zone, member.capabilities) for row in shown],
        next_cursor=cursors.page_cursor(last["due_at"] or last["created_at"], last["id"])
        if more and last
        else None,
        total=total,
        day=listing.started.astimezone(zone).date(),
        counts=VisitCounts(all=total, **{state: by_state.get(state, 0) for state in STATES}),
        removed=[row["id"] for row in listing.removed],
        sync_cursor=None if more else cursors.sync_cursor(listing.started),
    )


async def read_one(session: AsyncSession, member: DeviceMember, visit_id: UUID) -> VisitOut:
    values = {"id": visit_id, "me": member.caller.user_id}
    found = await visit_queries.rows(session, visit_queries.ONE, values)
    if not found:
        raise ProblemError(NOT_FOUND)
    parts = await read_parts(session, found)
    return visit_of(found[0], parts, await zone_of(session), member.capabilities)


async def get_visit(member: DeviceMember, workspace_id: UUID, visit_id: UUID) -> VisitOut:
    checked(member, workspace_id, Capability.VISITS_READ)
    async with member.caller.transaction() as session:
        return await read_one(session, member, visit_id)


# The phone's reads of its visits: the download since a cursor with tombstones, and one visit.
