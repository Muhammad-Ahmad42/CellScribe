from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.core.releases import Release
from cellscribe.modules.changes import repository
from cellscribe.modules.changes import verification_repository as verifications
from cellscribe.modules.changes.verification_repository import NewVerification
from cellscribe.modules.changes.verify import Subject, decide

STEPS = {"compare": "Comparing the windows"}


class BadPayloadError(ValueError):
    pass


async def run_verification(session: AsyncSession, change_id: UUID, again: bool = False) -> UUID | None:
    row = await repository.get(session, change_id)
    if row is None or row["status"] != "done" or row["done_at"] is None:
        return None
    if not again and await verifications.history(session, change_id):
        return None
    subject = Subject(row["done_at"], row["window_days"], row["cell_ids"], row["target_kpi"])
    decided = await decide(session, subject)
    made = uuid7()
    summary = decided.computed.model_dump_json(by_alias=True)
    new = NewVerification(made, change_id, decided.verdict, decided.first, decided.last, summary)
    await verifications.insert(session, new)
    detail = {"verification_id": str(made), "verdict": decided.verdict}
    await verifications.audit(session, "verification.decided", change_id, detail)
    return made


async def verify_change(context: JobContext) -> None:
    try:
        change_id = UUID(str(context.payload["change_id"]))
    except (KeyError, ValueError) as error:
        raise BadPayloadError from error
    await context.set_step("compare")
    async with context.transaction() as session:
        await run_verification(session, change_id, bool(context.payload.get("rerun")))


KINDS: tuple[JobKind, ...] = (
    JobKind(
        "verify_change",
        "workspace",
        verify_change,
        "Compare a change's windows",
        release=Release.V1,
        timeout_seconds=300,
        steps=STEPS,
    ),
)


# The verdict job: compares a change's before and after windows and writes its verification.
