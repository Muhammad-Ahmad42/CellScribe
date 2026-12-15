from typing import Any

from cellscribe.modules.agent import (
    ask_flow,
    audit,
    classified,
    prompts,
    question,
    repository,
    settings,
    thread_context,
)
from cellscribe.modules.agent.attachments import hand_attachments
from cellscribe.modules.agent.classify import CLASSIFY_SCHEMA, parse_classification
from cellscribe.modules.agent.graph.deps import Deps, Question, ask
from cellscribe.modules.agent.graph.state import AgentState
from cellscribe.modules.agent.plan import PLAN_SCHEMA, checked_plan
from cellscribe.modules.agent.release import decide

KPI_REPORT = "kpi_report"


async def classify(deps: Deps, state: AgentState) -> dict[str, Any]:
    await deps.step("classify")
    message = await deps.inbound()
    async with deps.tx() as session:
        earlier = await thread_context.earlier_of(session, deps.ports, deps.run.id)
    prompt = prompts.classify_prompt(message, earlier)
    raw = await ask(deps, Question("classify", prompts.SYSTEM, prompt, CLASSIFY_SCHEMA))
    found = parse_classification(raw)
    async with deps.tx() as session:
        rule = await settings.rule_for(session, found.email_type)
        verdict = decide(found.email_type, found.confidence_pct, rule, deps.settings, message.from_addr)
        info = {"type": found.email_type, "confidence_pct": found.confidence_pct}
        run_id = deps.run.id
        if verdict.code == "low_confidence" and await question.may_ask(
            session, run_id, message, deps.settings, found.email_type
        ):
            await ask_flow.start(session, deps.run, found, info)
            return {
                "email_type": found.email_type,
                "confidence_pct": found.confidence_pct,
                "outcome": ask_flow.OUTCOME,
            }
        done = classified.Classified(run_id, message.message_id, found.email_type, info)
        await classified.settle(session, done, verdict)
        if verdict.approve and found.email_type == KPI_REPORT:
            await hand_attachments(session, deps.ports, message.message_id, deps.settings)
    return {
        "email_type": found.email_type,
        "confidence_pct": found.confidence_pct,
        "outcome": verdict.code or "",
        "list_id": "" if rule.recipient_list_id is None else str(rule.recipient_list_id),
    }


async def plan(deps: Deps, state: AgentState) -> dict[str, Any]:
    await deps.step("plan")
    message = await deps.inbound()
    email_type = state["email_type"]
    prompt = prompts.plan_prompt(message, email_type)
    raw = await ask(deps, Question("plan", prompts.SYSTEM, prompt, PLAN_SCHEMA))
    steps = checked_plan(raw, email_type, message.received_at.date(), deps.settings.max_tool_calls)
    async with deps.tx() as session:
        await repository.move(session, deps.run.id, repository.Move("running_tools"))
        run_id = deps.run.id
        detail: dict[str, object] = {"steps": len(steps), "tools": [each.tool for each in steps]}
        await audit.record(session, run_id, "agent_run.planned", f"agent.agent_run:{run_id}", detail)
    return {"plan": [each.model_dump(mode="json") for each in steps]}


# The nodes that decide: classify (then the release rules in code) and plan (the model's plan, validated).
