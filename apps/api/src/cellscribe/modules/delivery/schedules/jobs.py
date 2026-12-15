from collections.abc import Mapping
from datetime import UTC, date, datetime, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.context import JobContext, JobDeferredError
from cellscribe.core.jobs.registry import JobKind
from cellscribe.core.zones import zone_on
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.reports.analysis_reads import day_runs
from cellscribe.modules.delivery.repository import NewReport
from cellscribe.modules.delivery.schedules import repository
from cellscribe.modules.delivery.schedules.timing import next_due, period_for

SCAN = text("SELECT delivery.enqueue_due_schedules(:limit)")
SCAN_LIMIT = 200
RECHECK_SECONDS = 120
TITLES = {"daily": "Daily", "weekly": "Weekly", "monthly": "Monthly"}


def _scope(row: Mapping[str, Any]) -> dict[str, Any]:
    groups, kpis = row["scope"].get("groups", "all"), row["scope"].get("kpis", "all")
    found: dict[str, Any] = {"kind": "all"} if groups == "all" else {"kind": "groups", "group_ids": groups}
    return found if kpis == "all" else {**found, "kpi_slots": kpis}


async def _create(session: AsyncSession, row: Mapping[str, Any], span: tuple[date, date]) -> UUID:
    report_id = uuid7()
    title = f"{TITLES[row['cadence']]} KPI report · {span[1]:%d %b %Y}"
    new = NewReport(
        report_id,
        row["cadence"],
        title,
        span[0],
        span[1],
        _scope(row),
        None,
        row["recipient_list_id"],
        list(row["formats"]),
        row["pdf_theme"],
    )
    await delivery.insert_report(session, new)
    await repository.link_report(session, report_id, row["id"])
    await delivery.audit(session, "report.created", f"delivery.report:{report_id}", {"kind": row["cadence"]})
    return report_id


async def _hand_over(session: AsyncSession, report_id: UUID, analysed: bool) -> None:
    if analysed:
        await delivery.enqueue(session, "report", {"report_id": str(report_id)}, f"report:{report_id}")
        return
    await delivery.mark_failed(session, report_id, "build", "no_analysis")
    await delivery.audit(session, "report.failed", f"delivery.report:{report_id}", {"stage": "build"})
    await delivery.enqueue(session, "notify", {"report_id": str(report_id)}, f"notify:report:{report_id}")


async def schedule_due(context: JobContext) -> None:
    schedule_id = UUID(str(context.payload["schedule_id"]))
    due = datetime.fromisoformat(str(context.payload["due_at"]))
    async with context.transaction() as session:
        row = await repository.get(session, schedule_id, lock=True)
        if row is None or row["paused_at"] is not None or row["next_due_at"] != due:
            return
        zone = await zone_on(session, due.date())
        span = period_for(row["cadence"], due.astimezone(zone).date())
        analysed = bool(await day_runs(session, span[1], span[1]))
        if not analysed and datetime.now(UTC) < due + timedelta(minutes=row["wait_minutes"]):
            raise JobDeferredError(RECHECK_SECONDS)
        await _hand_over(session, await _create(session, row, span), analysed)
        days = (row["weekday"], row["month_day"])
        later = next_due(row["cadence"], row["at_local"], days, zone, max(due, datetime.now(UTC)))
        await repository.advance(session, schedule_id, later)


async def schedule_scan(context: JobContext) -> None:
    async with context.transaction() as session:
        await session.execute(SCAN, {"limit": SCAN_LIMIT})


KINDS = (
    JobKind(
        "schedule_scan", "platform", schedule_scan, "Queue the schedules that are due", timeout_seconds=60
    ),
    JobKind("schedule_due", "workspace", schedule_due, "Make a scheduled report", timeout_seconds=120),
)


# The schedule jobs: the minute's scan of due schedules, and one due schedule's report with its next time.
