from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.roles import Role
from cellscribe.core.etags import IfMatch, require_match
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.agent import announce, audit, complaint_flow, repository, settings
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.agent.hashing import content_hash
from cellscribe.modules.agent.links import strip_links
from cellscribe.modules.agent.reads.reply_view import compose_reply
from cellscribe.modules.agent.schemas_replies import Reply, ReplyUpdate
from cellscribe.modules.ai import service as ai
from cellscribe.modules.workflow import service as workflow

EMPTY = FieldError(pointer="/body", detail="The reply has no text left once links that are not allowed go.")
LOCKED_TEXT = "This reply was already sent or withdrawn, so it can't be edited."


async def may_edit(session: AsyncSession, context: WorkspaceContext, reply: replies.ReplyRow) -> bool:
    if Capability.REPLIES_EDIT in context.capabilities:
        return True
    mine = await repository.assignee_of(session, reply.run_id) == context.user_id
    return (
        Capability.COMPLAINTS_REPLY in context.capabilities
        and reply.kind == complaint_flow.REPLY_KIND
        and mine
    )


async def _checked(
    session: AsyncSession, draft: replies.DraftRow, body: str
) -> tuple[str, dict[str, object]]:
    found = await settings.ensure_settings(session)
    written = strip_links(body, found.link_allowlist)
    if not written:
        raise ProblemError(VALIDATION, errors=[EMPTY])
    packet = None if draft.facts_packet_id is None else await ai.read_packet(session, draft.facts_packet_id)
    result = ai.check_text(written, packet or ai.Packet(facts=()))
    check = {**draft.number_check, "ok": result.ok, "matched": result.matched, "total": result.total}
    return written, {**check, "fallback": False}


async def edit_reply(
    context: WorkspaceContext, reply_id: UUID, change: ReplyUpdate, expected: IfMatch
) -> Reply:
    async with context.transaction() as session:
        reply = await replies.get_reply(session, reply_id, lock=True)
        draft = None if reply is None else await replies.latest_draft(session, reply_id)
        if reply is None or draft is None:
            raise ProblemError(NOT_FOUND)
        if not await may_edit(session, context, reply):
            raise ProblemError(NOT_FOUND if context.role is Role.CARE_AGENT else FORBIDDEN)
        require_match(expected, reply.version)
        if reply.state not in ("drafted", "waiting"):
            raise ProblemError(FORBIDDEN, LOCKED_TEXT)
        written, check = await _checked(session, draft, change.body)
        hashed = content_hash(draft.subject, written)
        edit = {"body": {"text": written}, "check": check, "hash": hashed, "by": context.user_id}
        version = await replies.write_version(session, reply_id, draft, edit)
        if reply.state == "waiting":
            await workflow.request_approval(
                session, complaint_flow.subject_type(reply.kind), reply_id, hashed, None
            )
        detail: dict[str, object] = {
            "reply_id": str(reply_id),
            "version": version,
            "by": str(context.user_id),
        }
        await audit.record_person(session, "reply.edited", f"agent.reply:{reply_id}", detail)
        await announce.reply_updated(session, reply_id, version)
        return await compose_reply(session, context, reply_id)


# A person's edit of a reply: a new draft version, links and figures checked again, the approval rehashed.
