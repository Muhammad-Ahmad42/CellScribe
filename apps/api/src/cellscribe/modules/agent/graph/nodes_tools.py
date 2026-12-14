import time
from typing import Any

from cellscribe.modules.agent import audit, repository
from cellscribe.modules.agent.facts import explained_facts, trend_facts, worst_facts
from cellscribe.modules.agent.graph.deps import Deps
from cellscribe.modules.agent.graph.state import AgentState
from cellscribe.modules.agent.plan import Step
from cellscribe.modules.ai.service import Fact
from cellscribe.modules.analysis import service as analysis


async def _run_step(deps: Deps, step: Step) -> list[Fact]:
    async with deps.tx() as session:
        if step.tool == "rank_worst_cells" and step.day is not None:
            return worst_facts(step.day, await analysis.rank_worst_cells(session, step.day, step.limit))
        if step.tool == "explain_cell" and step.day is not None and step.cell_id is not None:
            return explained_facts(await analysis.explain_cell(session, step.day, step.cell_id))
        if step.tool == "kpi_trend" and step.cell_id is not None and step.slot is not None:
            return trend_facts(step, await analysis.kpi_trend(session, step.cell_id, step.slot, step.days))
    return []


async def run_tools(deps: Deps, state: AgentState) -> dict[str, Any]:
    await deps.step("run_tools")
    facts: list[Fact] = []
    for position, raw in enumerate(state.get("plan", []), start=1):
        step = Step.model_validate(raw)
        started = time.monotonic()
        found = await _run_step(deps, step)
        facts.extend(found)
        args = step.model_dump(mode="json")
        async with deps.tx() as session:
            output: dict[str, object] = {"facts": len(found)}
            ms = int((time.monotonic() - started) * 1000)
            await repository.add_tool_call(
                session, deps.run.id, repository.ToolLog(position, step.tool, args, output, ms)
            )
            run_id = deps.run.id
            await audit.record(
                session,
                run_id,
                "agent_run.tool_called",
                f"agent.agent_run:{run_id}",
                {"tool": step.tool, **output},
            )
    if not facts:
        async with deps.tx() as session:
            await repository.move(
                session, deps.run.id, repository.Move("closed", outcome="no_data", finished=True)
            )
        return {"facts": [], "outcome": "no_data"}
    return {"facts": [each.model_dump(mode="json") for each in facts]}


# The tool node: each planned read runs once under the workspace, is logged and audited, and yields facts.
