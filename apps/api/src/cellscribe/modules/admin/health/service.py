import asyncio
from datetime import UTC, datetime

from fastapi import Request

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.composed_parts import Part, compose_part
from cellscribe.core.http_hardening import trace_id_for
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.modules.admin.health import parts
from cellscribe.modules.admin.health.alerts import all_alerts
from cellscribe.modules.admin.health.schemas import (
    AiSpendPart,
    DataHealthPart,
    MailboxPart,
    QueuePart,
    ReportsPart,
    ServiceHealth,
)


def meta[T](part: Part[T]) -> dict[str, object]:
    return {"status": part.status, "checked_at": part.checked_at, "trace_id": part.trace_id}


async def service_health(context: WorkspaceContext, registry: JobRegistry, request: Request) -> ServiceHealth:
    trace = trace_id_for(request)
    mailbox, reports, queue, health, spend = await asyncio.gather(
        compose_part("mailbox", lambda: parts.mailbox_read(context), trace),
        compose_part("reports", lambda: parts.reports_read(context), trace),
        compose_part("queue", lambda: parts.queue_read(context, registry), trace),
        compose_part("data_health", lambda: parts.data_health_read(context), trace),
        compose_part("ai_spend", lambda: parts.ai_spend_read(context), trace),
    )
    return ServiceHealth(
        generated_at=datetime.now(UTC),
        alerts=all_alerts(mailbox, reports, queue, health, spend),
        mailbox=MailboxPart.model_validate({**meta(mailbox), "value": mailbox.value}),
        reports=ReportsPart.model_validate(
            {**meta(reports), "value": None if reports.value is None else reports.value.reports}
        ),
        queue=QueuePart.model_validate({**meta(queue), "value": queue.value}),
        data_health=DataHealthPart.model_validate({**meta(health), "value": health.value}),
        ai_spend=AiSpendPart.model_validate({**meta(spend), "value": spend.value}),
    )


# The composed service health read: five parts in parallel, each within 2 s, 200 while any part loads.
