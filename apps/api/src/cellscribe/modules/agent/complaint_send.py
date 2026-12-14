from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import CONTENT_CHANGED, FORBIDDEN, NOT_FOUND, ProblemError
from cellscribe.modules.agent import announce, audit, complaint_flow, repository
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.agent.complaint_detail import approval_of
from cellscribe.modules.agent.texts import ALREADY_SENT_FOR_APPROVAL, FIGURE_HELD_DETAIL
from cellscribe.modules.intake import service as intake
from cellscribe.modules.workflow import service as workflow


async def send_for_approval(
    session: AsyncSession, context: WorkspaceContext, run_id: UUID, content_hash: str
) -> dict[str, object]:
    run = await repository.get_run(session, run_id)
    reply = None if run is None else await replies.find_for_run(session, run_id, complaint_flow.REPLY_KIND)
    assignee = None if run is None else await repository.assignee_of(session, run_id)
    if run is None or reply is None or assignee != context.user_id:
        raise ProblemError(NOT_FOUND)
    reply = await replies.get_reply(session, reply.id, lock=True) or reply
    draft = await replies.latest_draft(session, reply.id)
    if reply.state != "drafted" or reply.approval_id is not None:
        raise ProblemError(ALREADY_SENT_FOR_APPROVAL)
    if draft is None:
        raise ProblemError(NOT_FOUND)
    if draft.content_hash != content_hash:
        raise ProblemError(CONTENT_CHANGED)
    if not draft.number_check.get("ok", True):
        raise ProblemError(FORBIDDEN, FIGURE_HELD_DETAIL)
    approval_id, _ = await workflow.request_approval(
        session, complaint_flow.REPLY_KIND, reply.id, content_hash, context.user_id
    )
    await repository.hold_reply(session, reply.id, approval_id)
    move = repository.Move("waiting", waiting_on="approval", outcome="awaiting_approval")
    await repository.move(session, run_id, move)
    detail: dict[str, object] = {"reply_id": str(reply.id), "approval_id": str(approval_id)}
    await audit.record_person(session, "complaint.sent_for_approval", f"agent.agent_run:{run_id}", detail)
    await announce.reply_updated(session, reply.id)
    await announce.run_updated(session, run_id)
    found = await workflow.approval_of_subject(session, context, complaint_flow.REPLY_KIND, reply.id)
    names = await intake.member_names(session)
    me = intake.person_of(names, context.user_id).model_dump(mode="json")
    shown = approval_of(found, me)
    if shown is None:
        raise ProblemError(NOT_FOUND)
    return shown


# A care agent's send for approval: the hash must match the draft, then the approval is requested.
