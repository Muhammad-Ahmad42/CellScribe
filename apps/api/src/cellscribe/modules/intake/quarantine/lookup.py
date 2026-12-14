from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.intake.people import member_names
from cellscribe.modules.intake.quarantine import repository
from cellscribe.modules.intake.quarantine.problems import QUARANTINE_HANDLED
from cellscribe.modules.intake.quarantine.repository import HoldRow, Window
from cellscribe.modules.intake.rules.shared import write_audit


async def handled(session: AsyncSession, email_id: UUID) -> ProblemError:
    outcome = await repository.latest_outcome(session, email_id)
    if outcome is None:
        return ProblemError(NOT_FOUND)
    names = await member_names(session)
    released = outcome.released_at is not None
    who = outcome.released_by if released else outcome.deleted_by
    name = names.get(who) if who is not None else None
    verb = "released" if released else "deleted"
    return ProblemError(QUARANTINE_HANDLED, f"{name or 'Someone'} already {verb} this email.")


async def open_hold(session: AsyncSession, email_id: UUID) -> HoldRow:
    rows = await repository.holds(session, Window(message=email_id))
    if rows:
        return rows[0]
    raise await handled(session, email_id)


async def announce(session: AsyncSession, email_id: UUID) -> None:
    await append_event(session, OutboxEvent(EventType.QUARANTINE_CHANGED, "email", str(email_id)))


async def record(
    session: AsyncSession, action: str, row: HoldRow, extra: dict[str, object] | None = None
) -> None:
    detail: dict[str, object] = {"message_id": str(row.message_id), "reasons": list(row.reason_codes)}
    await write_audit(session, action, f"intake.mail_message:{row.message_id}", {**detail, **(extra or {})})
    await announce(session, row.message_id)


# What the held-email changes share: finding the open hold, the "already handled" answer, audit and event.
