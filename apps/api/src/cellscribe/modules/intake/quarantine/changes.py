from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.problems import ProblemError
from cellscribe.core.queue.schemas import JobRef
from cellscribe.integrations.storage.interface import Storage
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.intake import repository as intake_repository
from cellscribe.modules.intake.people import member_names, person_of
from cellscribe.modules.intake.quarantine import repository
from cellscribe.modules.intake.quarantine.checks import is_infected, sender_authenticated
from cellscribe.modules.intake.quarantine.lookup import announce, handled, open_hold, record
from cellscribe.modules.intake.quarantine.problems import (
    QUARANTINE_INFECTED,
    QUARANTINE_NOT_SCANNED,
    SENDER_NOT_AUTHENTICATED,
)
from cellscribe.modules.intake.quarantine.scanned import is_unscanned
from cellscribe.modules.intake.quarantine.schemas import (
    AllowlistEntry,
    EmailRef,
    QuarantineReleaseAccepted,
)
from cellscribe.modules.intake.rules.allowlist_service import add_pattern

UNSCANNED_DETAIL = (
    "Some of this email was never scanned for viruses. Delete it and ask the sender to send it again."
)
INFECTED_DETAIL = (
    "The virus scan found an infected attachment. Delete this email and ask the sender for a clean copy."
)
UNTRUSTED_DETAIL = "This email failed authentication, so its sender can't go on the allowlist."


async def release(session: AsyncSession, context: WorkspaceContext, email_id: UUID) -> Answer:
    row = await open_hold(session, email_id)
    files = await repository.attachments(session, email_id)
    if is_infected(row, files):
        raise ProblemError(QUARANTINE_INFECTED, INFECTED_DETAIL)
    if is_unscanned(row, files):
        raise ProblemError(QUARANTINE_NOT_SCANNED, UNSCANNED_DETAIL)
    released_at = await repository.release(session, row.hold_id, context.user_id)
    if released_at is None:
        raise await handled(session, email_id)
    dedupe = f"agent:{email_id}" if row.stage == "gate" else f"agent:{email_id}:released"
    job = await intake_repository.enqueue(session, "agent", {"message_id": str(email_id)}, dedupe)
    await record(session, "quarantine.released", row)
    names = await member_names(session)
    accepted = QuarantineReleaseAccepted(
        email_id=email_id,
        released_by=person_of(names, context.user_id),
        released_at=released_at,
        job=JobRef(id=str(job)),
    )
    return Answer(202, accepted)


async def _remove_objects(
    session: AsyncSession, storage: Storage, context: WorkspaceContext, keys: list[str]
) -> None:
    for value in keys:
        key = StorageKey(value)
        if key.workspace_id == context.workspace_id:
            await storage.delete(key)


async def delete(
    session: AsyncSession, context: WorkspaceContext, storage: Storage, email_id: UUID
) -> Answer:
    row = await open_hold(session, email_id)
    files = await repository.attachments(session, email_id)
    if not await repository.mark_deleted(session, row.hold_id, context.user_id):
        raise await handled(session, email_id)
    keys = [row.raw_key, *(item.object_key for item in files if item.object_key)]
    await _remove_objects(session, storage, context, keys)
    await repository.clear_object_keys(session, email_id)
    await record(session, "quarantine.deleted", row)
    return Answer(204, EmailRef(email_id=email_id))


async def allow_sender(session: AsyncSession, context: WorkspaceContext, email_id: UUID) -> Answer:
    row = await open_hold(session, email_id)
    address = row.from_addr
    if not sender_authenticated(row):
        raise ProblemError(SENDER_NOT_AUTHENTICATED, UNTRUSTED_DETAIL)
    entry, created = await add_pattern(session, context, address, None, "allowlist.sender_added")
    await announce(session, email_id)
    body = AllowlistEntry(
        id=entry.id, pattern=entry.pattern, added_by=entry.added_by, added_at=entry.added_at
    )
    return Answer(201 if created else 200, body)


# The held emails' changes: release (first caller wins), delete with its files, and allowing the exact sender.
