import asyncio
from datetime import UTC, date, datetime, timedelta

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.composed_parts import Part, compose_part
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.analysis.service import DayFigures
from cellscribe.modules.manager import repository
from cellscribe.modules.manager.availability import availability_read
from cellscribe.modules.manager.parts import as_part, failed_part, read_marks
from cellscribe.modules.manager.schemas import MissingReason
from cellscribe.modules.manager.schemas_overview import (
    AvailabilityPart,
    ImpactCount,
    ImpactFigures,
    ImpactPart,
    IssueCountFigures,
    IssuesPart,
    ManagerOverview,
)

TREND_DAYS = 14
USERS_LINE = "users affected"
FAILED_LINE = "failed attempts"
BASIS = "Each cell counted once, at its worst issue of the day"
NOT_COUNTED = "Not counted for this KPI"


async def figures_read(context: WorkspaceContext) -> list[DayFigures]:
    async with context.transaction() as session:
        latest = await analysis.latest_day(session)
        if latest is None:
            return []
        return await analysis.day_figures(session, latest - timedelta(days=TREND_DAYS - 1), latest)


async def name_read(context: WorkspaceContext) -> str:
    async with context.transaction() as session:
        return await repository.workspace_name(session)


def issue_figures(shown: list[DayFigures]) -> IssueCountFigures | None:
    if not shown:
        return None
    last = shown[-1]
    return IssueCountFigures(
        critical=last.critical,
        major=last.major,
        total=last.total,
        trend_critical=[each.critical for each in shown],
        trend_major=[each.major for each in shown],
    )


def reason_of(count: int | None, text: str | None) -> MissingReason | None:
    return None if count is not None else MissingReason(code="not_counted", text=text or NOT_COUNTED)


def impact_figures(shown: list[DayFigures]) -> ImpactFigures | None:
    if not shown:
        return None
    last = shown[-1]
    users = ImpactCount(
        count=last.users,
        missing_reason=reason_of(last.users, last.users_missing),
        line=USERS_LINE,
        trend=[each.users for each in shown],
    )
    failed = ImpactCount(
        count=last.failed,
        missing_reason=reason_of(last.failed, last.failed_missing),
        line=FAILED_LINE,
        trend=[each.failed for each in shown],
    )
    return ImpactFigures(users=users, attempts=failed, basis=BASIS)


async def availability_part(
    context: WorkspaceContext, figures: Part[list[DayFigures]], days: list[date], trace_id: str
) -> AvailabilityPart:
    if figures.status == "unavailable":
        return AvailabilityPart.model_validate(failed_part(figures))
    part = await compose_part("availability", lambda: availability_read(context, days), trace_id)
    return AvailabilityPart.model_validate(as_part(part, part.value))


async def get_overview(context: WorkspaceContext, trace_id: str) -> ManagerOverview:
    figures = await compose_part("figures", lambda: figures_read(context), trace_id)
    shown = figures.value or []
    days = [each.day for each in shown]
    availability, marks, name = await asyncio.gather(
        availability_part(context, figures, days, trace_id),
        read_marks(context, trace_id),
        name_read(context),
    )
    if figures.status == "unavailable":
        issues, impact = failed_part(figures), failed_part(figures)
    else:
        issues, impact = as_part(figures, issue_figures(shown)), as_part(figures, impact_figures(shown))
    return ManagerOverview(
        day=days[-1] if days else None,
        workspace_name=name,
        days=days,
        window_days=14,
        availability=availability,
        issues=IssuesPart.model_validate(issues),
        impact=ImpactPart.model_validate(impact),
        partial=marks[0],
        stale=marks[1],
        checked_at=datetime.now(UTC),
    )


# H1's composed read: the day's figures and availability each within 2 s, with the marks and the name.
