from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.registry import EventType
from cellscribe.core.jobs import repository as queue
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.workflow import records, repository, subjects
from cellscribe.modules.workflow.audit.jobs import KINDS as AUDIT_KINDS
from cellscribe.modules.workflow.records import Decided
from cellscribe.modules.workflow.requests import request_approval

SWEEPS = text("SELECT core.enqueue_due_approval_sweeps()")
NOTIFY = "notify"


class BadPayloadError(ValueError):
    pass


def subject_of(context: JobContext) -> tuple[str, UUID]:
    for subject_type, key in subjects.PAYLOAD_KEYS.items():
        raw = context.payload.get(key)
        if raw is not None:
            try:
                return subject_type, UUID(str(raw))
            except ValueError as error:
                raise BadPayloadError from error
    raise BadPayloadError


async def approval_request(context: JobContext) -> None:
    subject_type, subject_id = subject_of(context)
    port = subjects.port_of(subject_type)
    if port is None:
        raise BadPayloadError
    async with context.transaction() as session:
        info = (await port.describe(session, [subject_id])).get(subject_id)
        if info is None:
            return
        approval_id, created = await request_approval(
            session, subject_type, subject_id, info.content_hash, None
        )
        if created:
            await records.announce(session, EventType.APPROVAL_REQUESTED, approval_id)
            detail = {"subject_type": subject_type, "subject_id": str(subject_id)}
            await records.write_audit(session, "approval.requested", f"approval:{approval_id}", detail)
            await queue.enqueue(
                session, NOTIFY, {"approval_id": str(approval_id)}, f"approval_requested:{approval_id}"
            )


async def remind_due(session: AsyncSession) -> int:
    ids = [each.id for each in (await session.execute(repository.REMIND)).all()]
    for approval_id in ids:
        await queue.enqueue(
            session,
            NOTIFY,
            {"approval_id": str(approval_id), "event": "reminder"},
            f"approval_reminder:{approval_id}",
        )
    return len(ids)


async def expire_due(session: AsyncSession) -> int:
    rows = (await session.execute(repository.EXPIRE)).all()
    for each in rows:
        kind = subjects.decision_kind(each.subject_type)
        if kind is not None:
            made = Decided(
                each.id, each.subject_type, each.subject_id, "expired", None, None, each.content_hash
            )
            payload = records.decision_payload(made, subjects.payload_key(each.subject_type))
            await records.enqueue_decision(session, kind, each.id, payload)
        await records.announce(session, EventType.APPROVAL_DECIDED, each.id)
        detail = {
            "subject_type": each.subject_type,
            "subject_id": str(each.subject_id),
            "outcome": "expired",
            "content_hash": each.content_hash,
            "version": await version_of(session, each.subject_type, each.subject_id),
        }
        await records.write_audit(session, "approval.expired", f"approval:{each.id}", detail)
    return len(rows)


async def version_of(session: AsyncSession, subject_type: str, subject_id: UUID) -> int | None:
    port = subjects.port_of(subject_type)
    info = None if port is None else (await port.describe(session, [subject_id])).get(subject_id)
    return None if info is None else info.version


async def approval_sweep(context: JobContext) -> None:
    async with context.transaction() as session:
        await remind_due(session)
    async with context.transaction() as session:
        await expire_due(session)


async def approval_expiry(context: JobContext) -> None:
    async with context.transaction() as session:
        await session.execute(SWEEPS)


KINDS: tuple[JobKind, ...] = (
    JobKind("approval_request", "workspace", approval_request, "Ask for an approval", timeout_seconds=120),
    JobKind(
        "approval_sweep", "workspace", approval_sweep, "Remind and expire approvals", timeout_seconds=120
    ),
    JobKind("approval_expiry", "platform", approval_expiry, "Queue approval sweeps", timeout_seconds=60),
    *AUDIT_KINDS,
)


# The approval jobs: ask for one, remind and expire waiting ones, and the minute's sweep of every workspace.
