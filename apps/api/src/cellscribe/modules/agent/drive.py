import os
from typing import Any

from langchain_core.runnables import RunnableConfig
from langgraph.graph.state import CompiledStateGraph

from cellscribe.core.jobs.context import JobContext
from cellscribe.modules.agent import closing
from cellscribe.modules.agent.graph import tracing
from cellscribe.modules.agent.graph.build import build_graph
from cellscribe.modules.agent.graph.checkpointer import TenantSaver
from cellscribe.modules.agent.graph.deps import AgentStoppedError, Deps
from cellscribe.modules.agent.graph.state import AgentState
from cellscribe.modules.agent.ports import AGENT_SERVICE, Ports, PortsMissingError
from cellscribe.modules.agent.types import RunRow, Settings
from cellscribe.modules.ai.service import MODEL_SERVICE, LazyRuntime


def services(context: JobContext) -> tuple[Ports, LazyRuntime]:
    ports, model = context.services.get(AGENT_SERVICE), context.services.get(MODEL_SERVICE)
    if not isinstance(ports, Ports) or not isinstance(model, LazyRuntime):
        raise PortsMissingError("the agent's ports or the model runtime are not wired")
    return ports, model


def _graph(
    context: JobContext, run: RunRow, found: Settings
) -> tuple[CompiledStateGraph[AgentState, Any, Any, Any], TenantSaver, RunnableConfig]:
    tracing.switch_off(os.environ)
    ports, model = services(context)
    workspace = context.workspace_id
    if workspace is None:
        raise ValueError("an agent job needs a workspace")
    deps = Deps(context.sessions, workspace, model, ports, run, found, context.set_step)
    saver = TenantSaver(context.sessions, workspace)
    config: RunnableConfig = {"configurable": {"thread_id": str(run.id)}}
    return build_graph(deps, saver), saver, config


async def has_next(context: JobContext, run: RunRow, found: Settings) -> bool:
    app, _, config = _graph(context, run, found)
    return bool((await app.aget_state(config)).next)


async def drive(context: JobContext, run: RunRow, found: Settings) -> None:
    app, saver, config = _graph(context, run, found)
    try:
        await app.ainvoke(None if await saver.aget_tuple(config) else {"outcome": ""}, config)
    except AgentStoppedError as stopped:
        code = str(stopped) or "stopped"
        async with context.transaction() as session:
            await closing.end(session, run.id, "failed", code, "agent_run.stopped")


# Takes a run's graph to its next pause or end from its checkpoint, shared by the agent and resume jobs.
