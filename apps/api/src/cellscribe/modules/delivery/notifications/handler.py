from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.jobs.context import JobContext
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.notifications import audience, items
from cellscribe.modules.delivery.notifications.approvals import notify_approval
from cellscribe.modules.delivery.notifications.plans import Plan, plan_for
from cellscribe.modules.delivery.reports.daily import ensure_daily_report
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.queue import EmailSpec, inside, queue_email


async def _mail(session: AsyncSession, plan: Plan) -> int:
    policy = await repository.policy(session)
    domains = [] if policy is None else list(policy["inside_domains"] or [])
    organisation = await outbound.organisation_id(session)
    made = 0
    for person in await audience.admins(session):
        address = str(person["email"]).lower()
        if not inside(address, domains):
            continue
        if plan.preference and not await outbound.email_enabled(session, person["user_id"], plan.preference):
            continue
        spec = EmailSpec(str(plan.template), address, "", f"notify:{plan.key}", plan.event, plan.resource[1])
        made += 1 if await queue_email(session, organisation, spec) is not None else 0
    return made


async def _report_plan(session: AsyncSession, report_id: UUID) -> Plan | None:
    report = await repository.get_report(session, report_id)
    if report is None or report["status"] not in ("sent", "failed"):
        return None
    kind = "report_sent" if report["status"] == "sent" else "report_not_built"
    if kind == "report_not_built" and report["failure_stage"] != "build":
        return None
    return Plan(kind, ("report", str(report_id)), Capability.REPORTS_READ, f"report:{report_id}")


async def _people(session: AsyncSession, plan: Plan) -> list[Mapping[str, Any]]:
    if plan.audience is not None:
        return await audience.holders(session, plan.audience)
    admins = await audience.admins(session)
    chosen = [each for each in admins if plan.only is not None and str(each["user_id"]) == plan.only]
    return chosen or admins


async def _run(session: AsyncSession, plan: Plan) -> None:
    people = await _people(session, plan)
    await items.write_items(session, people, plan.kind, plan.resource, plan.key)
    if plan.template is not None:
        await _mail(session, plan)
    if plan.kind == "analysis_finished":
        await ensure_daily_report(session, UUID(plan.resource[1]))


async def notify(context: JobContext) -> None:
    async with context.transaction() as session:
        if "approval_id" in context.payload:
            key = await notify_approval(session, context.payload)
            if key is not None:
                await repository.audit(
                    session, "notify.handled", "delivery.notify:approval_requested", {"key": key}
                )
            return
        found = plan_for(context.payload)
        if found is None and "report_id" in context.payload:
            found = await _report_plan(session, UUID(str(context.payload["report_id"])))
        if found is not None:
            await _run(session, found)
            await repository.audit(
                session, "notify.handled", f"delivery.notify:{found.kind}", {"key": found.key}
            )


# The notify job: O3 items for the audience, the M9 and M10 emails to workspace admins, the daily report.
