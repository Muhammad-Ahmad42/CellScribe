from uuid import UUID

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.delivery import repository as delivery
from cellscribe.modules.delivery.lists import changes, repository
from cellscribe.modules.delivery.lists.subject import register

OUTCOMES = {"rejected": "rejected", "expired": "expired"}


async def change_decision(context: JobContext) -> None:
    change_id = UUID(str(context.payload["subject_id"]))
    outcome = str(context.payload.get("outcome"))
    async with context.transaction() as session:
        found = await repository.get_change(session, change_id, lock=True)
        if found is None or found["state"] != "pending":
            return
        target = f"delivery.recipient_list:{found['list_id']}"
        if outcome != "approved":
            await repository.close_change(session, change_id, OUTCOMES.get(outcome, "expired"))
            await delivery.audit(session, f"recipient_list.change_{outcome}", target, {})
            return
        if found["content_hash"] != context.payload.get("content_hash"):
            await delivery.audit(session, "recipient_list.change_refused", target, {"reason": "hash"})
            return
        await changes.apply(session, found)
        await repository.close_change(session, change_id, "applied")
        await delivery.audit(session, "recipient_list.changed", target, {"change": str(change_id)})


register()
KINDS = (JobKind(changes.DECISION, "workspace", change_decision, "Apply a list change decision"),)


# The list change decision job: approved changes apply to the list, rejected and expired ones only close.
