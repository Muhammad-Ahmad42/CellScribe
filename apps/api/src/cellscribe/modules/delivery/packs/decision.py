from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.outside.queue import queue_pack
from cellscribe.modules.delivery.packs import repository as packs
from cellscribe.modules.delivery.packs.subject import DECISION, register

WAITING = "waiting_for_approval"


async def _release(session: AsyncSession, pack_id: UUID, digest: str, approval: str) -> None:
    mark = {"hash": digest, "approval_id": approval, "at": datetime.now(UTC).isoformat()}
    await packs.set_status(session, pack_id, "built", {"released": mark})
    await repository.audit(session, "compliance_pack.approved", f"delivery.report:{pack_id}", {})
    await queue_pack(session, pack_id)


async def pack_decision(context: JobContext) -> None:
    pack_id = UUID(str(context.payload["subject_id"]))
    outcome = str(context.payload.get("outcome"))
    async with context.transaction() as session:
        row = await packs.lock(session, pack_id)
        if row is None or row["status"] != WAITING:
            return
        target = f"delivery.report:{pack_id}"
        digest = f"sha256:{row['content_hash']}"
        if outcome != "approved":
            await packs.set_status(session, pack_id, "built")
            await repository.audit(session, f"compliance_pack.{outcome}", target, {})
            return
        if digest != context.payload.get("content_hash"):
            await packs.set_status(session, pack_id, "built")
            await repository.audit(session, "compliance_pack.decision_refused", target, {"reason": "hash"})
            return
        await _release(session, pack_id, digest, str(context.payload.get("approval_id")))


register()
KINDS = (JobKind(DECISION, "workspace", pack_decision, "Apply a compliance pack decision"),)


# The pack decision job: an approval with the stored hash releases the pack to be sent; others reopen it.
