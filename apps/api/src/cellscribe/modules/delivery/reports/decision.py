from uuid import UUID

from sqlalchemy import text

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports.subject import DECISION, register
from cellscribe.modules.delivery.sending.report_queue import queue_report

RELEASE = text(
    "UPDATE delivery.report SET status = 'built', version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id AND status = 'waiting_for_approval'"
)
NOT_APPROVED = "not_approved"


async def report_decision(context: JobContext) -> None:
    report_id = UUID(str(context.payload["subject_id"]))
    outcome = str(context.payload.get("outcome"))
    async with context.transaction() as session:
        report = await repository.lock_report(session, report_id)
        if report is None or report["status"] != "waiting_for_approval":
            return
        target = f"delivery.report:{report_id}"
        stored = await repository.get_report(session, report_id)
        if outcome != "approved":
            await repository.mark_failed(session, report_id, "delivery", NOT_APPROVED)
            await repository.audit(session, f"report.{outcome}", target, {})
            return
        if stored is None or stored["content_hash"] != context.payload.get("content_hash"):
            await repository.audit(session, "report.decision_refused", target, {"reason": "hash"})
            return
        await session.execute(RELEASE, {"id": report_id})
        await repository.audit(session, "report.approved", target, {})
        await queue_report(session, report_id)


register()
KINDS = (JobKind(DECISION, "workspace", report_decision, "Apply a report decision"),)


# The report decision job: an approval with the stored hash sends the report; others send nothing.
