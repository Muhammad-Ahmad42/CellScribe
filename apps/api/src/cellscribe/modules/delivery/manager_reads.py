from dataclasses import dataclass
from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

GRACE_MINUTES = 15
LATE_SHOWN = 20
SCHEDULED = text(
    "SELECT id, title, created_at, sent_at, status FROM delivery.report "
    "WHERE workspace_id = core.current_workspace() AND schedule_id IS NOT NULL "
    "AND created_at >= :start AND created_at < :end ORDER BY created_at, id"
)


@dataclass(frozen=True)
class LateReport:
    report_id: UUID
    title: str
    due_at: datetime
    sent_at: datetime


@dataclass(frozen=True)
class ReportDelivery:
    total: int
    on_time: int
    late: int
    not_delivered: int
    late_reports: list[LateReport]


def delivery_of(
    rows: list[tuple[UUID, str, datetime, datetime | None, str]], grace: timedelta
) -> ReportDelivery:
    on_time = late = 0
    shown: list[LateReport] = []
    for report_id, title, due, sent, status in rows:
        if status != "sent" or sent is None:
            continue
        if sent <= due + grace:
            on_time += 1
        else:
            late += 1
            shown.append(LateReport(report_id, title, due, sent))
    return ReportDelivery(len(rows), on_time, late, len(rows) - on_time - late, shown[:LATE_SHOWN])


async def scheduled_report_delivery(session: AsyncSession, start: datetime, end: datetime) -> ReportDelivery:
    found = (await session.execute(SCHEDULED, {"start": start, "end": end})).all()
    rows = [(r.id, str(r.title), r.created_at, r.sent_at, str(r.status)) for r in found]
    return delivery_of(rows, timedelta(minutes=GRACE_MINUTES))


# The manager pages' read of delivery: scheduled reports against their due times, on time, late or not sent.
