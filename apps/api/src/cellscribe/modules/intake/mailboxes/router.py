from typing import Annotated

from fastapi import APIRouter, Depends, Query

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.intake.mailboxes import service
from cellscribe.modules.intake.mailboxes.schemas import MailboxPage

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["emails"])


@router.get(
    "/mailboxes",
    operation_id="listMailboxes",
    response_model=MailboxPage,
    summary="List the workspace's connected mailboxes",
    description=(
        "Each mailbox with its address, kind, state, since when, and when its last email arrived. "
        "Never a credential. Needs threads.read."
    ),
)
async def list_mailboxes(
    context: Annotated[WorkspaceContext, Depends(require(Capability.THREADS_READ))],
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> MailboxPage:
    return await service.list_mailboxes(context, cursor, limit)


# The mailboxes' route for F1 and J7.
