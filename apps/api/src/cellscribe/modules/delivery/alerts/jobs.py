from collections.abc import Mapping
from datetime import date
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.alerts import repository
from cellscribe.modules.delivery.alerts.figure import crossed, group_figure
from cellscribe.modules.delivery.sending.alert_queue import queue_alert


async def _check(
    session: AsyncSession, rule: dict[str, Any], day: date, aggregations: Mapping[int, str]
) -> None:
    figure = await group_figure(
        session, rule["group_id"], rule["slot"], aggregations.get(rule["slot"], "mean"), day
    )
    if figure is None:
        return
    past = crossed(rule["operator"], figure, rule["threshold"])
    if past and rule["state"] == "inside":
        await repository.set_state(session, rule["id"], "past", True)
        await queue_alert(session, rule["id"], day)
        payload = {"alert_rule_id": str(rule["id"]), "day": day.isoformat()}
        await delivery.enqueue(session, "notify", payload, f"notify:alert:{rule['id']}:{day}")
        await delivery.audit(
            session, "alert_rule.fired", f"delivery.alert_rule:{rule['id']}", {"day": str(day)}
        )
    elif not past and rule["state"] == "past":
        await repository.set_state(session, rule["id"], "inside", False)


async def alert_check(context: JobContext) -> None:
    day = date.fromisoformat(str(context.payload["day"]))
    async with context.transaction() as session:
        known = {slot: each.agg for slot, each in (await catalogue_names.kpis(session)).items()}
        for rule in await repository.active(session):
            await _check(session, rule, day, known)


KINDS = (
    JobKind("alert_check", "workspace", alert_check, "Check the alert rules for a day", timeout_seconds=300),
)


# The alert check job: each active rule against the day's group figure; one email and item per crossing.
