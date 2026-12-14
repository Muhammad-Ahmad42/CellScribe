import asyncio
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from typing import cast

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.composed_parts import compose_part
from cellscribe.core.zones import day_start, local_day, zone_on
from cellscribe.modules.agent import service as agent
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.delivery import service as delivery
from cellscribe.modules.manager.parts import as_part, read_marks
from cellscribe.modules.manager.schemas import MissingReason
from cellscribe.modules.manager.schemas_operations import (
    DataHealthPart,
    DayScore,
    EmailCounts,
    EmailsPart,
    EmailType,
    LateReport,
    Operations,
    Period,
    RepliesPart,
    ReplyCounts,
    ReportCounts,
    ReportsPart,
    TypeCount,
)

PERIOD_DAYS: dict[str, int] = {"7d": 7, "14d": 14, "30d": 30}
NO_DATA = "No data arrived"


@dataclass(frozen=True)
class Window:
    first: date
    last: date
    start: datetime
    end: datetime

    @property
    def days(self) -> list[date]:
        return [self.first + timedelta(days=each) for each in range((self.last - self.first).days + 1)]


async def window_of(context: WorkspaceContext, period: str) -> Window:
    now = datetime.now(UTC)
    async with context.transaction() as session:
        zone = await zone_on(session, now.date())
        last = local_day(now, zone) - timedelta(days=1)
        first = last - timedelta(days=PERIOD_DAYS[period] - 1)
        start = day_start(first, await zone_on(session, first))
        end = day_start(last + timedelta(days=1), await zone_on(session, last + timedelta(days=1)))
    return Window(first, last, start, end)


async def emails_read(context: WorkspaceContext, span: Window) -> EmailCounts:
    async with context.transaction() as session:
        found = await agent.emails_by_type(session, span.start, span.end)
    rows = [
        TypeCount(
            email_type=cast(EmailType, each.email_type),
            count=each.count,
            sent_on_its_own=each.sent_on_its_own,
            approved_then_sent=each.approved_then_sent,
        )
        for each in found
    ]
    return EmailCounts(total=sum(each.count for each in rows), by_type=rows)


async def replies_read(context: WorkspaceContext, span: Window) -> ReplyCounts:
    async with context.transaction() as session:
        found = await agent.reply_figures(session, span.start, span.end)
    return ReplyCounts(
        total=found.sent_on_its_own + found.approved_then_sent,
        sent_on_its_own=found.sent_on_its_own,
        approved_then_sent=found.approved_then_sent,
        waiting=found.waiting,
    )


async def reports_read(context: WorkspaceContext, span: Window) -> ReportCounts:
    async with context.transaction() as session:
        found = await delivery.scheduled_report_delivery(session, span.start, span.end)
    late = [LateReport.model_validate(each, from_attributes=True) for each in found.late_reports]
    return ReportCounts(
        total=found.total,
        on_time=found.on_time,
        late=found.late,
        not_delivered=found.not_delivered,
        late_reports=late,
    )


async def health_read(context: WorkspaceContext, span: Window) -> list[DayScore]:
    async with context.transaction() as session:
        found = {each.day: each for each in await analysis.day_figures(session, span.first, span.last)}
    scores: list[DayScore] = []
    for day in span.days:
        run = found.get(day)
        score = None if run is None else run.health_score
        why = None if score is not None else MissingReason(code="not_scored_yet", text=NO_DATA)
        scores.append(DayScore(day=day, score=score, missing_reason=why))
    return scores


async def get_operations(context: WorkspaceContext, period: str, trace_id: str) -> Operations:
    span = await window_of(context, period)
    emails, replies, reports, health, marks = await asyncio.gather(
        compose_part("emails", lambda: emails_read(context, span), trace_id),
        compose_part("replies", lambda: replies_read(context, span), trace_id),
        compose_part("reports", lambda: reports_read(context, span), trace_id),
        compose_part("data_health", lambda: health_read(context, span), trace_id),
        read_marks(context, trace_id),
    )
    scored = [each for each in health.value or [] if each.score is not None]
    return Operations.model_validate(
        {
            "period": cast(Period, period),
            "from": span.first,
            "to": span.last,
            "days_in_period": PERIOD_DAYS[period],
            "days_with_data": len(scored),
            "emails": EmailsPart.model_validate(as_part(emails, emails.value)),
            "replies": RepliesPart.model_validate(as_part(replies, replies.value)),
            "reports": ReportsPart.model_validate(as_part(reports, reports.value)),
            "data_health": DataHealthPart.model_validate(as_part(health, health.value)),
            "partial": marks[0],
            "stale": marks[1],
            "checked_at": datetime.now(UTC),
        }
    )


# H3's composed read: emails, replies, reports and data health over 7, 14 or 30 days, each within 2 s.
