from collections.abc import Awaitable, Callable
from functools import partial
from typing import Any

from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph

from cellscribe.modules.agent.graph import nodes_draft, nodes_early, nodes_tools
from cellscribe.modules.agent.graph.deps import Deps
from cellscribe.modules.agent.graph.state import AgentState

Node = Callable[[Deps, AgentState], Awaitable[dict[str, Any]]]


def _after_classify(state: AgentState) -> str:
    return "plan" if state.get("outcome") == "" else END


def _after_tools(state: AgentState) -> str:
    return "draft" if state.get("outcome") == "" else END


def build_graph(deps: Deps, saver: BaseCheckpointSaver[Any]) -> CompiledStateGraph[AgentState, Any, Any, Any]:
    graph = StateGraph(AgentState)
    nodes: dict[str, Node] = {
        "classify": nodes_early.classify,
        "plan": nodes_early.plan,
        "run_tools": nodes_tools.run_tools,
        "draft": nodes_draft.draft,
        "release": nodes_draft.release,
    }
    for name, node in nodes.items():
        graph.add_node(name, partial(node, deps))
    graph.add_edge(START, "classify")
    graph.add_conditional_edges("classify", _after_classify, {"plan": "plan", END: END})
    graph.add_edge("plan", "run_tools")
    graph.add_conditional_edges("run_tools", _after_tools, {"draft": "draft", END: END})
    graph.add_edge("draft", "release")
    graph.add_edge("release", END)
    return graph.compile(checkpointer=saver)


# The graph: classify, plan, run tools, draft, release; a hand-over ends it early.
