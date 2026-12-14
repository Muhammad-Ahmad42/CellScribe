from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.sending import outbound

NOTIFY = "notify"
NO_ADDRESS = "no_address_accepted"


async def settle_report(session: AsyncSession, report_id: UUID) -> None:
    report = await repository.lock_report(session, report_id)
    if report is None or report["status"] != "built":
        return
    pending, sent, _total = await outbound.report_rows(session, report_id)
    if pending:
        return
    target = f"delivery.report:{report_id}"
    if sent:
        await repository.mark_sent(session, report_id)
        await append_event(session, OutboxEvent(EventType.REPORT_SENT, "report", str(report_id)))
        await repository.audit(session, "report.sent", target, {"addresses": sent})
    else:
        await repository.mark_failed(session, report_id, "delivery", NO_ADDRESS)
        await repository.audit(session, "report.failed", target, {"stage": "delivery"})
    payload = {"report_id": str(report_id)}
    await repository.enqueue(session, NOTIFY, payload, f"notify:report:{report_id}")


# Settling a report: the last outbound row to end sets it sent, or failed at delivery when none was accepted.
