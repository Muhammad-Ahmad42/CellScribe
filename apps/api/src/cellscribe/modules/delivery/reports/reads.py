from datetime import UTC, date, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports import cursor
from cellscribe.modules.delivery.reports.schemas import ReportPage
from cellscribe.modules.delivery.reports.view import to_report
from cellscribe.modules.delivery.repository import ListFilter

BRANDING = text("SELECT display_name FROM delivery.branding WHERE workspace_id = core.current_workspace()")
FALLBACK_NAME = "CellScribe"
KINDS = frozenset({"daily", "weekly", "monthly", "on_demand"})


async def display_name(session: AsyncSession) -> str:
    found = await session.scalar(BRANDING)
    return FALLBACK_NAME if found is None else str(found)


def parse_kinds(raw: str | None) -> list[str] | None:
    if raw is None:
        return None
    wanted = [each for each in raw.split(",") if each in KINDS]
    return wanted or None


async def report_page(
    session: AsyncSession,
    state: Literal["ready", "generating", "failed"] | None,
    kinds: str | None,
    day: date | None,
    paging: tuple[str | None, int],
) -> ReportPage:
    after, limit = cursor.decode(paging[0]), paging[1]
    found = ListFilter(state, parse_kinds(kinds), day, after, limit + 1)
    rows = await repository.list_reports(session, found)
    shown = rows[:limit]
    last = shown[-1] if len(rows) > limit else None
    next_cursor = None if last is None else cursor.encode(last["created_at"], UUID(str(last["id"])))
    return ReportPage(
        checked_at=datetime.now(UTC),
        data=[to_report(each) for each in shown],
        stale=None,
        next_cursor=next_cursor,
    )


# Report reads: the branding name and one page of reports from G1's filters.
