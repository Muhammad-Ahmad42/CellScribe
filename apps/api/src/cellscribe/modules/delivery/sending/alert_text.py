from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import catalogue_names
from cellscribe.modules.delivery.alerts import repository


async def alert_values(session: AsyncSession, ref: str) -> dict[str, object]:
    rule_id, _, day = ref.partition(":")
    rule = await repository.get(session, UUID(rule_id))
    if rule is None:
        raise LookupError("alert_rule")
    group = await catalogue_names.group_name(session, rule["group_id"]) or "A group"
    label = await catalogue_names.rule_label(
        session, rule["group_id"], rule["slot"], rule["operator"], rule["threshold"]
    )
    return {"headline": f"KPI alert · {group}", "detail": f"{label} on {day}."}


# The words of an M5 email, from the rule and the day its reference names.
