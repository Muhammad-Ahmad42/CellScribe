from collections.abc import Mapping, Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.text.escaping import escape_line
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.intake import service as intake
from cellscribe.modules.workflow import service as workflow

REPLY = "reply"
DECISION_KIND = "reply_decision"
TITLE_LIMIT = 120


def counts(check: Mapping[str, object]) -> workflow.NumberCheck:
    total, matched = int(str(check.get("total") or 0)), int(str(check.get("matched") or 0))
    held = 0 if check.get("ok", True) else max(total - matched, 1)
    return workflow.NumberCheck(matched, total, held)


class ReplySubject:
    async def describe(
        self, session: AsyncSession, ids: Sequence[UUID]
    ) -> Mapping[UUID, workflow.SubjectInfo]:
        found: dict[UUID, workflow.SubjectInfo] = {}
        for reply_id in ids:
            reply = await replies.get_reply(session, reply_id)
            draft = None if reply is None else await replies.latest_draft(session, reply_id)
            if reply is None or draft is None:
                continue
            message = await intake.read_message(session, reply.message_id)
            subject = (
                "an email" if message is None else escape_line(message.subject, TITLE_LIMIT) or "an email"
            )
            editors = frozenset({draft.written_by}) if draft.written_by else frozenset()
            found[reply_id] = workflow.SubjectInfo(
                title=f"Reply to {subject}",
                label="Reply",
                content_hash=draft.content_hash,
                number_check=counts(draft.number_check),
                built_at=draft.created_at,
                sent_at=reply.sent_at,
                target_nav="emailAgent.reply",
                target_params={"replyId": str(reply_id)},
                editors=editors,
                superseded=reply.state == "withdrawn",
                version=draft.draft_version,
            )
        return found

    async def check(self, session: AsyncSession, subject_id: UUID, content_hash: str) -> workflow.Verdict:
        reply = await replies.get_reply(session, subject_id, lock=True)
        draft = None if reply is None else await replies.latest_draft(session, subject_id)
        if reply is None or draft is None:
            return workflow.Verdict(False, "not_found")
        if reply.state == "withdrawn":
            return workflow.Verdict(False, "superseded")
        if reply.state != "waiting":
            return workflow.Verdict(False, "not_waiting")
        if draft.content_hash != content_hash:
            return workflow.Verdict(False, "content_changed")
        if counts(draft.number_check).held_back:
            return workflow.Verdict(False, "figure_held")
        return workflow.Verdict(True)


def register() -> None:
    workflow.register_subject(REPLY, ReplySubject(), DECISION_KIND)
    workflow.register_subject("complaint_reply", ReplySubject(), DECISION_KIND)


# The reply as an approval subject: described and checked against its latest draft's content hash.
