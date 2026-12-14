from uuid import UUID

from sqlalchemy import text

from cellscribe.core.jobs.audit_kinds import expected_head, storage_of
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind

VERIFY = text(
    "SELECT checked, last_seq, broken_at, reason, head_seq "
    "FROM audit.verify_workspace_chain(:by, :job, :seq, :hash)"
)


class BadPayloadError(ValueError):
    pass


async def audit_check(context: JobContext) -> None:
    workspace = context.workspace_id
    raw = context.payload.get("requester_id")
    if workspace is None or raw is None:
        raise BadPayloadError
    try:
        requester = UUID(str(raw))
    except ValueError as error:
        raise BadPayloadError from error
    await context.set_step("audit_chain")
    expected = await expected_head(storage_of(context), "event", str(workspace))
    seq, value = expected if expected is not None else (None, None)
    async with context.transaction() as session:
        values = {"by": requester, "job": context.id, "seq": seq, "hash": value}
        await session.execute(VERIFY, values)


KINDS: tuple[JobKind, ...] = (
    JobKind(
        "audit_check",
        "workspace",
        audit_check,
        "Check the audit chain",
        timeout_seconds=600,
        steps={"audit_chain": "Check the audit chain"},
    ),
)


# The audit_check job: walks this workspace's chain against the digest's head and records who asked.
