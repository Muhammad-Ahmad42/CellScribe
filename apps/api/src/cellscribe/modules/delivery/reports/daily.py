from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports.analysis_reads import run_of
from cellscribe.modules.delivery.repository import NewReport
from cellscribe.modules.delivery.sending.report_queue import usable_list

REPORT = "report"


async def ensure_daily_report(session: AsyncSession, run_id: UUID) -> UUID | None:
    run = await run_of(session, run_id)
    if run is None or await repository.report_for_run(session, run_id) is not None:
        return None
    policy = await repository.policy(session)
    list_id = None if policy is None else policy["recipient_list_id"]
    if not await usable_list(session, list_id):
        list_id = None
    report_id = uuid7()
    title = f"Daily KPI report · {run.day.day} {run.day:%b}"
    new = NewReport(
        report_id, "daily", title, run.day, run.day, {"kind": "all"}, run_id, list_id, ["pdf"], "light"
    )
    await repository.insert_report(session, new)
    await repository.audit(session, "report.created", f"delivery.report:{report_id}", {"kind": "daily"})
    await repository.enqueue(session, REPORT, {"report_id": str(report_id)}, f"{REPORT}:{report_id}")
    return report_id


# The daily report: made once for each finished whole-day run, sent to its list if that may receive it.
