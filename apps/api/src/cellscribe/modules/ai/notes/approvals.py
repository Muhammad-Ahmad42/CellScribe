from collections.abc import Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.workflow.service import Approval, approval_of_subject

NOTE = "note"


async def approvals_of(
    session: AsyncSession, context: WorkspaceContext, note_ids: Sequence[UUID]
) -> dict[UUID, Approval]:
    found: dict[UUID, Approval] = {}
    for note_id in note_ids:
        approval = await approval_of_subject(session, context, NOTE, note_id)
        if approval is not None:
            found[note_id] = approval
    return found


def is_waiting_for_you(approval: Approval) -> bool:
    return approval.status == "pending" and bool(approval.allowed_actions)


# A note's approval as workflow composes it, and whether it waits on the caller.
