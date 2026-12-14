from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Request

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import UNAVAILABLE, ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.modules.delivery.outside.outgoing import read_outgoing
from cellscribe.modules.delivery.outside.schemas import OutgoingMessage

router = APIRouter(tags=["approvals"])
Reader = Annotated[
    WorkspaceContext, Depends(require(Capability.APPROVALS_READ, release=FlagName.EXTERNAL_SENDS))
]
ApprovalId = Annotated[
    UUID, Path(alias="approvalId", description="The approval whose message is about to be sent.")
]


@router.get(
    "/approvals/{approvalId}/outgoing",
    operation_id="getApprovalOutgoing",
    response_model=OutgoingMessage,
    summary="Get an approval's message exactly as it will be sent",
    description="Rendered by the send job's code, with the hash O6 posts back. Needs approve allowed.",
)
async def get_outgoing(context: Reader, request: Request, approval_id: ApprovalId) -> OutgoingMessage:
    runtime: StorageRuntime | None = request.app.state.storage
    if runtime is None:
        raise ProblemError(UNAVAILABLE)
    async with context.transaction() as session:
        return await read_outgoing(session, context, runtime.storage, approval_id)


# The outgoing route: an approval's message for O6, behind external_sends.
