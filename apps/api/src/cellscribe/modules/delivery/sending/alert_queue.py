from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.alerts import repository as rules
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.queue import EmailSpec, inside, queue_email
from cellscribe.modules.delivery.sending.report_queue import usable_list

ALERT_PREFERENCE = "alert"


async def queue_alert(session: AsyncSession, rule_id: UUID, day: date) -> int:
    rule = await rules.get(session, rule_id)
    if rule is None or not await usable_list(session, rule["recipient_list_id"]):
        return 0
    policy = await repository.policy(session)
    domains = [] if policy is None else list(policy["inside_domains"] or [])
    people = {str(each["email"]).lower(): each for each in await outbound.members(session)}
    organisation = await outbound.organisation_id(session)
    made = 0
    for address in await repository.list_addresses(session, rule["recipient_list_id"]):
        member = people.get(address)
        if not inside(address, domains):
            continue
        if member is not None and not await outbound.email_enabled(
            session, member["user_id"], ALERT_PREFERENCE
        ):
            continue
        ref = f"{rule_id}:{day}"
        spec = EmailSpec(
            "M5", address, "KPI alert", f"alert:{ref}", None, ref, None, rule["recipient_list_id"]
        )
        made += 1 if await queue_email(session, organisation, spec) is not None else 0
    return made


# Queueing an alert's email: one M5 per list address that is inside, opted in and not suppressed.
