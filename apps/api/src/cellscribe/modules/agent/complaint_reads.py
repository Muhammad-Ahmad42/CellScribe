from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.authz.roles import Role
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.text.escaping import escape_line
from cellscribe.modules.agent import complaint_repository as store
from cellscribe.modules.agent import cursor
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.agent.complaint_repository import ComplaintRow
from cellscribe.modules.agent.reads import reply_view
from cellscribe.modules.agent.schemas_complaints import ComplaintItem, ComplaintPage
from cellscribe.modules.intake import service as intake

REJECTED = ("reply_rejected", "approval_expired")
STEPS = {
    "classifying": "matching_place",
    "planning": "matching_place",
    "running_tools": "checking_cells",
    "drafting": "writing_draft",
    "releasing": "checking_figures",
}
APPROVER_LABEL = "The approver named in the agent's settings"
RULE_LABEL = "Complaint replies: a named approver decides"
WITHHELD_TEXT = {
    "figure_held": "A figure in the draft is held back, so it can't go for approval yet.",
    "already_sent": "This reply was already sent for approval.",
    "missing_capability": "Only a care agent can reply to a complaint.",
}


def scope_user(context: WorkspaceContext) -> UUID | None:
    return context.user_id if context.role is Role.CARE_AGENT else None


def state_of(row: ComplaintRow) -> str:
    if row.state == "done" or row.reply_state == "sent":
        return "sent"
    if row.outcome_code in REJECTED:
        return "returned"
    if row.state in ("failed", "needs_attention", "closed"):
        return "failed"
    if row.waiting_on == "care_agent":
        return "needs_reply"
    if row.waiting_on == "approval" or row.reply_state in ("waiting", "sending"):
        return "waiting_for_approval"
    return "checking"


def withheld(action: str, code: str) -> dict[str, object]:
    roles = list(required_roles_text(Capability.COMPLAINTS_REPLY))
    return {"action": action, "code": code, "reason": WITHHELD_TEXT[code], "required_roles": roles}


async def actions_of(
    session: AsyncSession, context: WorkspaceContext, row: ComplaintRow, state: str
) -> tuple[list[str], list[dict[str, object]]]:
    if state == "needs_reply" and Capability.COMPLAINTS_REPLY not in context.capabilities:
        return [], [
            withheld("reply", "missing_capability"),
            withheld("send_for_approval", "missing_capability"),
        ]
    if state in ("waiting_for_approval", "sent"):
        return [], [withheld("send_for_approval", "already_sent")]
    draft = None if row.reply_id is None else await replies.latest_draft(session, row.reply_id)
    if state != "needs_reply" or draft is None:
        return [], []
    if not draft.number_check.get("ok", True):
        return ["reply"], [withheld("send_for_approval", "figure_held")]
    return ["reply", "send_for_approval"], []


async def item_of(
    session: AsyncSession, context: WorkspaceContext, row: ComplaintRow, names: dict[UUID, str]
) -> dict[str, object]:
    state = state_of(row)
    allowed, held = await actions_of(session, context, row, state)
    sender = escape_line(row.from_addr, 320)
    return {
        "id": row.id,
        "email_id": row.message_id,
        "label": escape_line(row.subject or "", 200) or "Complaint",
        "state": state,
        "step": STEPS.get(row.state) if state == "checking" else None,
        "received_at": row.received_at,
        "forwarded_by": {"name": escape_line(row.from_name or "", 200) or None, "address": sender},
        "assignee": None
        if row.assignee_id is None
        else intake.person_of(names, row.assignee_id).model_dump(mode="json"),
        "verdict": None if state == "checking" else "not_enough_data",
        "allowed_actions": allowed,
        "withheld_actions": held,
    }


async def list_page(
    session: AsyncSession, context: WorkspaceContext, page: str | None, limit: int
) -> ComplaintPage:
    user = scope_user(context)
    after = cursor.decode(page)
    rows = await store.list_page(session, user, after, limit + 1)
    names = await intake.member_names(session)
    shown = [
        ComplaintItem.model_validate(await item_of(session, context, each, names)) for each in rows[:limit]
    ]
    more = len(rows) > limit
    return ComplaintPage(
        scope="assigned" if user is not None else "all",
        total=await store.total(session, user),
        approver_label=APPROVER_LABEL,
        rule_label=RULE_LABEL,
        data=shown,
        next_cursor=cursor.encode(shown[-1].received_at, shown[-1].id) if more else None,
        stale=None,
    )


async def find(session: AsyncSession, context: WorkspaceContext, run_id: UUID) -> ComplaintRow:
    row = await store.one(session, scope_user(context), run_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return row


async def draft_of(session: AsyncSession, row: ComplaintRow, sender: str) -> dict[str, object] | None:
    reply = None if row.reply_id is None else await replies.get_reply(session, row.reply_id)
    draft = None if reply is None else await replies.latest_draft(session, reply.id)
    if reply is None or draft is None:
        return None
    names = await intake.member_names(session)
    author = "CellScribe" if draft.written_by is None else intake.person_of(names, draft.written_by).name
    shown = reply_view.draft_of(draft, author)
    return {
        **shown,
        "reply_id": str(reply.id),
        "version": reply.version,
        "to_label": sender,
        "content_hash": draft.content_hash,
    }


# The complaint list's composition: state, step, actions and assignee per run, scoped to the caller.
