from dataclasses import dataclass, replace
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.agent import prompts, settings
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.agent.reads import state
from cellscribe.modules.agent.reads.reply_view import approval_of, draft_of
from cellscribe.modules.agent.schemas_runs import AgentRun
from cellscribe.modules.agent.texts import RULE_LABELS
from cellscribe.modules.agent.types import Settings
from cellscribe.modules.workflow import service as workflow
from cellscribe.modules.workflow.schemas import Approval

RUN = text(
    "SELECT id, message_id, attempt, state, waiting_on, outcome_code, email_type, classification, fields, "
    "autonomy, tokens_in, tokens_out, tool_calls, versions, started_at, finished_at, waiting_since "
    "FROM agent.agent_run WHERE id = :id"
)
CALLS = text(
    "SELECT tool, access, coalesce(input_summary, tool) AS input_summary, output_summary, duration_ms, state "
    "FROM agent.tool_call WHERE run_id = :id ORDER BY position"
)
SENT = text("SELECT count(*) FROM agent.reply WHERE run_id = :id AND state IN ('sending', 'sent')")
REPLY_OF = text("SELECT id FROM agent.reply WHERE run_id = :id")
TOKENS_IN = 30000
TOKENS_OUT = 4000
RERUNNABLE = ("failed", "needs_attention", "closed")


def steps_of(found: dict[str, object]) -> list[dict[str, object]]:
    done = str(found["state"]) in ("done", "closed", "waiting", "failed")
    keys = ["received", "gating", "classifying", "planning", "running_tools", "drafting", "releasing"]
    return [
        {
            "key": key,
            "state": "done" if done or key in ("received", "gating") else "not_run",
            "started_at": found["started_at"],
            "finished_at": found["finished_at"],
            "line_params": {},
        }
        for key in keys
    ]


def budget(used: object, limit: int) -> dict[str, object]:
    return {"used": int(str(used)), "limit": limit}


def email_of(found: RowMapping, row: RowMapping) -> state.EmailRow:
    return replace(
        state.EmailRow(**dict(row)),
        run_id=found["id"],
        run_state=found["state"],
        waiting_on=found["waiting_on"],
        outcome_code=found["outcome_code"],
        run_type=found["email_type"],
        classification=found["classification"],
        finished_at=found["finished_at"],
        waiting_since=found["waiting_since"],
    )


def release_of(rule: str, approval: Approval | None) -> dict[str, object]:
    if approval is None:
        return {"rule_label": rule, "approval": None}
    shown = {
        **(approval_of(approval, rule) or {}),
        "allowed_actions": list(approval.allowed_actions),
        "withheld_actions": [each.model_dump(mode="json") for each in approval.withheld_actions],
    }
    return {"rule_label": rule, "approval": shown}


def delivery_of(reply: replies.ReplyRow | None) -> dict[str, object]:
    sent = reply is not None and reply.state == "sent"
    return {
        "status": "sent" if sent else "not_sent",
        "sent_at": None if reply is None else reply.sent_at,
        "attempts": 0,
        "kind": "reply" if reply else "none",
        "to": [],
        "cc": [],
    }


def draft_block(reply: replies.ReplyRow | None, draft: replies.DraftRow | None) -> dict[str, object] | None:
    if reply is None or draft is None:
        return None
    extra = {"reply_id": str(reply.id), "kind": reply.kind, "data_used": None}
    return {**draft_of(draft, "CellScribe"), **extra, "not_checked": [], "not_enough_data": []}


def budgets_of(found: RowMapping, limit: int) -> dict[str, object]:
    return {
        "tool_calls": budget(found["tool_calls"], limit),
        "tokens_in": budget(found["tokens_in"], TOKENS_IN),
        "tokens_out": budget(found["tokens_out"], TOKENS_OUT),
    }


@dataclass(frozen=True)
class Gathered:
    found: RowMapping
    email: state.EmailRow
    limits: Settings
    calls: list[dict[str, object]]
    reply: replies.ReplyRow | None
    draft: replies.DraftRow | None
    approval: Approval | None
    rerun: bool


async def gather(session: AsyncSession, context: WorkspaceContext, run_id: UUID) -> Gathered:
    found = (await session.execute(RUN, {"id": run_id})).mappings().first()
    if found is None:
        raise ProblemError(NOT_FOUND)
    query = state.email_sql("v.id = :id AND v.workspace_id = core.current_workspace()")
    row = (await session.execute(query, {"id": found["message_id"]})).mappings().one()
    calls = [dict(each) for each in (await session.execute(CALLS, {"id": run_id})).mappings()]
    reply_id = await session.scalar(REPLY_OF, {"id": run_id})
    reply = None if reply_id is None else await replies.get_reply(session, reply_id)
    draft = None if reply is None else await replies.latest_draft(session, reply.id)
    approval = None
    if reply is not None:
        approval = await workflow.approval_of_subject(session, context, "reply", reply.id)
    sent = int(await session.scalar(SENT, {"id": run_id}) or 0)
    can = Capability.AGENT_RUNS_RERUN in context.capabilities
    rerun = found["state"] in RERUNNABLE and not sent and can
    limits = await settings.ensure_settings(session)
    return Gathered(found, email_of(found, row), limits, calls, reply, draft, approval, rerun)


async def run_view(session: AsyncSession, context: WorkspaceContext, run_id: UUID) -> AgentRun:
    got = await gather(session, context, run_id)
    found, email = got.found, got.email
    shown, detail = state.state_of(email)
    classification = {
        "email_type": state.type_of(email),
        "confidence": state.confidence_of(email),
        "floor_pct": got.limits.confidence_floor,
    }
    rule = RULE_LABELS["approve" if got.draft else "hand_over"]
    return AgentRun.model_validate(
        {
            **{key: found[key] for key in ("attempt", "state", "waiting_on", "autonomy", "started_at")},
            "id": run_id,
            "email_id": found["message_id"],
            "status": shown,
            "state_detail": detail,
            "classification": classification,
            "fields": None,
            "tool_calls": got.calls,
            "draft": draft_block(got.reply, got.draft),
            "release": release_of(rule, got.approval),
            "delivery": delivery_of(got.reply),
            "steps": steps_of(dict(found)),
            "analysis_run": None,
            "budgets": budgets_of(found, got.limits.max_tool_calls),
            "versions": {"prompt": prompts.PROMPT_VERSION, "tools": "v1", "model": "default"},
            "finished_at": found["finished_at"],
            "partial": None,
            "allowed_actions": ["rerun"] if got.rerun else [],
            "withheld_actions": [],
        }
    )


# One agent run for F3: the classification, tool calls, draft, release and delivery, budgets and versions.
