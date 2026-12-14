from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.queue import EmailSpec, inside, queue_email

REPORT_PREFERENCE = "report_sent"


async def usable_list(session: AsyncSession, list_id: UUID | None) -> bool:
    if list_id is None:
        return False
    found = await repository.recipient_list(session, list_id)
    return found is not None and found["kind"] == "internal" and found["status"] == "approved"


async def queue_report(session: AsyncSession, report_id: UUID) -> int:
    report = await repository.get_report(session, report_id)
    if (
        report is None
        or report["status"] != "built"
        or not await usable_list(session, report["recipient_list_id"])
    ):
        return 0
    policy = await repository.policy(session)
    domains = [] if policy is None else list(policy["inside_domains"] or [])
    people = {str(each["email"]).lower(): each for each in await outbound.members(session)}
    organisation = await outbound.organisation_id(session)
    made = 0
    for address in await repository.list_addresses(session, report["recipient_list_id"]):
        member = people.get(address)
        if not inside(address, domains):
            continue
        if member is not None and not await outbound.email_enabled(
            session, member["user_id"], REPORT_PREFERENCE
        ):
            continue
        spec = EmailSpec(
            "M4", address, report["title"], f"report:{report_id}", None, str(report_id), report_id
        )
        made += 1 if await queue_email(session, organisation, spec) is not None else 0
    return made


# Queueing a built report's email: one M4 per list address that is inside, opted in and not suppressed.
