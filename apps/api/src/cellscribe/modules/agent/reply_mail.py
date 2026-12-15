import re
from dataclasses import replace

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import mailer, repository
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.delivery.service import agent_mail
from cellscribe.modules.intake import service as intake

IDS = re.compile(r"<[^<>\s]+>")
SENT_ONLY = "You get this because you sent the email it answers."


def why_line(lists: tuple[str, ...]) -> str:
    if not lists:
        return SENT_ONLY
    names = ", ".join(lists)
    return f"You get this because you sent the email it answers, or you're on the {names} list."


def link_for(base: str, reply: replies.ReplyRow, email_type: str | None) -> str | None:
    if reply.kind == "complaint_reply":
        return f"{base}/complaints?complaint={reply.run_id}"
    if email_type == "analysis_request":
        return f"{base}/emails/{reply.message_id}"
    return None


def threaded(message: intake.AgentMessage, to: str, subject: str, text: str) -> mailer.Threaded:
    ids = IDS.findall(message.internet_message_id)
    return mailer.Threaded(
        to, subject, text, ids[0] if ids else "", " ".join(IDS.findall(message.references))
    )


async def build_reply(
    session: AsyncSession,
    base: str,
    reply: replies.ReplyRow,
    draft: replies.DraftRow,
    message: intake.AgentMessage,
) -> mailer.Threaded:
    run = await repository.get_run(session, reply.run_id)
    members = await agent_mail.list_members(session, draft.recipient_list_ids, message.from_addr)
    values = agent_mail.ReplyValues(
        draft.subject,
        draft.body,
        await agent_mail.workspace_name(session),
        why_line(members.names if members.addresses else ()),
        link_for(base, reply, run.email_type if run else None),
    )
    shown = agent_mail.render_reply(values)
    thread = threaded(message, message.from_addr, shown.subject, shown.text)
    return replace(thread, html=shown.html, cc=members.addresses)


# Builds the approved reply as M6: the sender, the approved list on Cc and one link by type.
