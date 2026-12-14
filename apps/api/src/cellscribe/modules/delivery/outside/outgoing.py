from collections.abc import Awaitable, Callable
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import check_capability
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import CONTENT_CHANGED, FORBIDDEN, NOT_FOUND, ProblemError
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.outside.message import Rendered, render_pack
from cellscribe.modules.delivery.outside.schemas import (
    OutgoingBody,
    OutgoingCheck,
    OutgoingFile,
    OutgoingMessage,
    OutgoingRecipient,
)
from cellscribe.modules.delivery.reports.files import ChangedReportError
from cellscribe.modules.workflow import service as workflow

Provider = Callable[[AsyncSession, Storage, UUID, UUID], Awaitable[Rendered]]
CAPABILITIES = {
    "compliance_pack": Capability.APPROVALS_DECIDE_COMPLIANCE_PACK,
    "external_reply": Capability.APPROVALS_DECIDE_EXTERNAL_REPLY,
}
PROVIDERS: dict[str, Provider] = {}
NOT_ALLOWED = "You can't approve this message."


def register_outgoing(subject_type: str, provider: Provider) -> None:
    PROVIDERS[subject_type] = provider


async def pack_provider(session: AsyncSession, storage: Storage, workspace: UUID, pack_id: UUID) -> Rendered:
    row = await repository.get_report(session, pack_id)
    if row is None or row["kind"] != "compliance_pack":
        raise ProblemError(NOT_FOUND)
    return await render_pack(session, storage, workspace, row)


register_outgoing("compliance_pack", pack_provider)


def to_message(approval_id: UUID, subject_type: str, shown: Rendered) -> OutgoingMessage:
    to = [OutgoingRecipient.model_validate(each) for each in shown.to]
    return OutgoingMessage.model_validate(
        {
            "approval_id": approval_id,
            "subject_type": subject_type,
            "to": [each.model_dump() for each in to],
            "cc": [],
            "subject": shown.subject,
            "body": OutgoingBody(html=shown.html, text=shown.text).model_dump(),
            "attachments": [
                OutgoingFile(
                    name=each.filename, size_bytes=len(each.data), media_type=each.media_type
                ).model_dump()
                for each in shown.attachments
            ],
            "number_check": OutgoingCheck(matched=shown.matched, total=shown.total).model_dump(),
            "content_hash": shown.content_hash,
        }
    )


async def read_outgoing(
    session: AsyncSession, context: WorkspaceContext, storage: Storage, approval_id: UUID
) -> OutgoingMessage:
    found = await workflow.subject_of_approval(session, approval_id)
    provider = None if found is None else PROVIDERS.get(found[0])
    if found is None or provider is None:
        raise ProblemError(NOT_FOUND)
    subject_type, subject_id = found
    check_capability(CAPABILITIES[subject_type], context.capabilities)
    approval = await workflow.approval_of_subject(session, context, subject_type, subject_id)
    if approval is None or approval.id != approval_id:
        raise ProblemError(NOT_FOUND)
    if "approve" not in approval.allowed_actions:
        raise ProblemError(FORBIDDEN, NOT_ALLOWED)
    try:
        shown = await provider(session, storage, context.workspace_id, subject_id)
    except ChangedReportError as error:
        raise ProblemError(CONTENT_CHANGED) from error
    return to_message(approval_id, subject_type, shown)


# The outgoing read behind O6: the approval's message from the code the send job uses, per subject type.
