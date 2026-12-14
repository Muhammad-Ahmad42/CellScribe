from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.roles import Role
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.text.escaping import escape_body, escape_line
from cellscribe.modules.agent import complaint_flow
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.agent.reads import state
from cellscribe.modules.agent.schemas_replies import Reply
from cellscribe.modules.intake import service as intake
from cellscribe.modules.workflow import service as workflow
from cellscribe.modules.workflow.schemas import Approval

RUN = text("SELECT classification, assignee_id FROM agent.agent_run WHERE id = :id")
DELIVERY = {"sending": "sending", "sent": "sent", "failed": "failed"}
RULE_WORDS = {"send": "Routine internal reply", "approve": "A named approver decides"}


def paragraphs(body: str) -> list[dict[str, object]]:
    parts = [each.strip() for each in body.split("\n\n") if each.strip()]
    return [{"kind": "paragraph", "segments": [{"text": each}]} for each in parts] or [
        {"kind": "paragraph", "segments": [{"text": "(empty)"}]}
    ]


def draft_of(draft: replies.DraftRow, author: str) -> dict[str, object]:
    check = draft.number_check
    held = [] if check.get("ok", True) else [{"figure": "A figure", "source_value": None}]
    return {
        "subject": draft.subject or "Reply",
        "attachments": [],
        "body": paragraphs(draft.body),
        "written_by": {
            "kind": draft.written_kind if draft.written_kind == "person" else "model",
            "name": author,
            "user_id": None if draft.written_by is None else str(draft.written_by),
        },
        "written_at": draft.created_at,
        "number_check": {
            "matched": check.get("matched", 0),
            "total": check.get("total", 0),
            "mismatches": held,
        },
        "fallback": None,
    }


def step(kind: str, current: bool, at: datetime | None) -> dict[str, object]:
    return {
        "kind": kind,
        "state": "current" if current else "done",
        "at": at,
        "by_name": None,
        "by_you": False,
        "line": None,
    }


def steps_of(reply: replies.ReplyRow, draft: replies.DraftRow) -> list[dict[str, object]]:
    found = [step("drafted", False, draft.created_at), step("checked", False, draft.created_at)]
    if reply.version > 1:
        found.append(step("edited", False, draft.created_at))
    mapping = {"waiting": "waiting", "sending": "sending", "sent": "sent", "failed": "send_failed"}
    last = mapping.get(reply.state)
    if reply.state == "withdrawn":
        found.append({**step("rejected", False, None), "state": "stopped"})
    elif last is not None:
        found.append(step(last, reply.state in ("waiting", "sending"), reply.sent_at))
    return found


def approval_of(found: Approval | None, label: str) -> dict[str, object] | None:
    if found is None:
        return None
    return {
        "id": found.id,
        "status": found.status,
        "decision": found.decision,
        "requested_at": found.requested_at,
        "decided_by": None if found.decided_by is None else found.decided_by.model_dump(mode="json"),
        "decided_at": found.decided_at,
        "reason_label": found.reason_label,
        "content_hash": found.content_hash,
        "rule_label": label,
        "approver_label": found.approver_label,
        "waiting_for_you": "approve" in found.allowed_actions,
    }


def actions_of(context: WorkspaceContext, reply: replies.ReplyRow, found: Approval | None) -> list[str]:
    allowed: list[str] = [] if found is None else list(found.allowed_actions)
    if Capability.REPLIES_EDIT in context.capabilities and reply.state in ("drafted", "waiting"):
        allowed.append("edit")
    return allowed


async def _reply_and_run(
    session: AsyncSession, context: WorkspaceContext, reply_id: UUID
) -> tuple[replies.ReplyRow, replies.DraftRow, Any]:
    reply = await replies.get_reply(session, reply_id)
    draft = None if reply is None else await replies.latest_draft(session, reply_id)
    if reply is None or draft is None:
        raise ProblemError(NOT_FOUND)
    run = (await session.execute(RUN, {"id": reply.run_id})).mappings().one()
    mine = reply.kind == "complaint_reply" and run["assignee_id"] == context.user_id
    if context.role == Role.CARE_AGENT and not mine:
        raise ProblemError(NOT_FOUND)
    return reply, draft, run


def _message_part(
    email: state.EmailRow, message: intake.AgentMessage | None, sender: str, subject: str
) -> dict[str, object]:
    content = "" if message is None else escape_body(message.body, 4000)
    return {
        "sender_name": escape_line(email.from_name or sender, 200),
        "sender_address": sender,
        "received_at": email.received_at,
        "subject": subject,
        "body": {"format": "text", "content": content},
        "gate_checks": [],
    }


def _rest(
    context: WorkspaceContext,
    reply: replies.ReplyRow,
    draft: replies.DraftRow,
    found: Approval | None,
    sender: str,
) -> dict[str, object]:
    withheld = [] if found is None else [w.model_dump(mode="json") for w in found.withheld_actions]
    return {
        "recipients": {"from_label": "CellScribe", "to": [{"label": sender, "external": False}], "cc": []},
        "approval": approval_of(found, RULE_WORDS["send"]),
        "delivery": {
            "status": DELIVERY.get(reply.state, "not_sent"),
            "sent_at": reply.sent_at,
            "attempts": 0,
        },
        "steps": steps_of(reply, draft),
        "figures": [],
        "partial": None,
        "allowed_actions": actions_of(context, reply, found),
        "withheld_actions": withheld,
    }


async def compose_reply(session: AsyncSession, context: WorkspaceContext, reply_id: UUID) -> Reply:
    reply, draft, run = await _reply_and_run(session, context, reply_id)
    message = await intake.read_message(session, reply.message_id)
    query = state.email_sql("v.id = :id AND v.workspace_id = core.current_workspace()")
    row = (await session.execute(query, {"id": reply.message_id})).mappings().one()
    email = state.EmailRow(**dict(row))
    found = await workflow.approval_of_subject(
        session, context, complaint_flow.subject_type(reply.kind), reply_id
    )
    names = await intake.member_names(session)
    author = "CellScribe" if draft.written_by is None else intake.person_of(names, draft.written_by).name
    subject = escape_line(message.subject, 200) if message else ""
    sender = escape_line(email.from_addr, 320)
    head: dict[str, object] = {
        "id": reply_id,
        "kind": reply.kind,
        "version": reply.version,
        "title": f"Reply to {subject or 'an email'}",
        "thread_label": subject or "Email",
        "email_type": state.type_of(email),
        "type_confidence_pct": int((run["classification"] or {}).get("confidence_pct", 0)),
        "email_id": reply.message_id,
        "care_agent": None,
        "message": _message_part(email, message, sender, subject),
        "draft": draft_of(draft, author),
    }
    return Reply.model_validate({**head, **_rest(context, reply, draft, found, sender)})


# One reply as F5 reads it: the message, the latest draft, recipients, approval, delivery and steps.
