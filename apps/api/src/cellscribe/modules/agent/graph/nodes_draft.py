from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import audit, complaint_flow, prompts, repository
from cellscribe.modules.agent.facts import build_packet
from cellscribe.modules.agent.graph.deps import Deps, Question, ask
from cellscribe.modules.agent.graph.state import AgentState
from cellscribe.modules.agent.hashing import content_hash
from cellscribe.modules.agent.links import strip_links
from cellscribe.modules.ai.service import (
    RESPONSE_JSON_SCHEMA,
    Fact,
    OutputRefusedError,
    Packet,
    accept_output,
    build_fallback,
    check_text,
)

ATTEMPTS = 2


def packet_of(state: AgentState) -> Packet:
    return build_packet([Fact.model_validate(each) for each in state.get("facts", [])])


async def _try(
    deps: Deps, packet: Packet, packet_id: UUID | None, attempt: int, problem: str | None
) -> tuple[str | None, str]:
    message = await deps.inbound()
    prompt = prompts.draft_prompt(message, packet, attempt, problem)
    hashed = packet.hash or ""
    question = Question("draft", prompts.DRAFT_SYSTEM, prompt, RESPONSE_JSON_SCHEMA, hashed, packet_id, True)
    raw = await ask(deps, question)
    if raw is None:
        return None, "model_error"
    try:
        written = strip_links(accept_output(raw, packet), deps.settings.link_allowlist)
    except OutputRefusedError as refused:
        return None, str(refused)
    result = check_text(written, packet)
    return (written, "") if result.ok else (None, "figure_not_in_facts")


async def write(deps: Deps, packet: Packet, packet_id: UUID | None) -> tuple[str, dict[str, Any]]:
    problem: str | None = None
    for attempt in range(1, ATTEMPTS + 1):
        written, problem = await _try(deps, packet, packet_id, attempt, problem)
        if written is not None:
            result = check_text(written, packet)
            return written, {"ok": True, "matched": result.matched, "total": result.total, "fallback": False}
    fallback = build_fallback(packet)
    return fallback.text, {
        "ok": True,
        "matched": len(packet.facts),
        "total": len(packet.facts),
        "fallback": True,
    }


async def draft(deps: Deps, state: AgentState) -> dict[str, Any]:
    await deps.step("draft")
    packet = packet_of(state)
    async with deps.tx() as session:
        await repository.move(session, deps.run.id, repository.Move("drafting"))
        kind = complaint_flow.reply_kind(state.get("email_type"))
        reply_id = await repository.ensure_reply(session, deps.run.id, deps.run.message_id, kind)
        packet_id = await deps.ports.packets.store(session, packet, reply_id)
    written, check = await write(deps, packet, packet_id)
    message = await deps.inbound()
    subject = "Re: " + (message.subject.replace("\r", " ").replace("\n", " ")[:190])
    return {
        "text": written,
        "check": {**check, "packet_id": None if packet_id is None else str(packet_id)},
        "subject": subject,
    }


async def _hold(deps: Deps, session: AsyncSession, reply_id: UUID, content: str, kind: str) -> str:
    run_id = deps.run.id
    detail: dict[str, object] = {"reply_id": str(reply_id), "hash": content}
    if await repository.assignee_of(session, run_id) is not None:
        move = repository.Move("waiting", waiting_on="care_agent", outcome="awaiting_care_agent")
    else:
        subject = complaint_flow.subject_type(kind)
        asked = await deps.ports.approvals.request(session, reply_id, content, subject)
        await repository.hold_reply(session, reply_id, asked)
        move = repository.Move("waiting", waiting_on="approval", outcome="awaiting_approval")
        detail["approval_id"] = str(asked)
    await repository.move(session, run_id, move)
    await audit.record(session, run_id, "agent_run.draft_ready", f"agent.agent_run:{run_id}", detail)
    return str(move.outcome)


async def release(deps: Deps, state: AgentState) -> dict[str, Any]:
    await deps.step("release")
    packet_id = state["check"].get("packet_id")
    lists = [UUID(state["list_id"])] if state.get("list_id") else []
    content = content_hash(state["subject"], state["text"])
    kind = complaint_flow.reply_kind(state.get("email_type"))
    async with deps.tx() as session:
        reply_id = await repository.ensure_reply(session, deps.run.id, deps.run.message_id, kind)
        values = {
            "run": deps.run.id,
            "reply": reply_id,
            "lists": lists,
            "subject": state["subject"],
            "body": {"text": state["text"]},
            "packet": None if packet_id is None else UUID(packet_id),
            "check": state["check"],
            "hash": content,
            "kind": kind,
        }
        await repository.insert_draft(session, values)
        outcome = await _hold(deps, session, reply_id, content, kind)
    return {"outcome": outcome}


# The drafting nodes: words from fact keys, the number check, then the draft and its approval request.
