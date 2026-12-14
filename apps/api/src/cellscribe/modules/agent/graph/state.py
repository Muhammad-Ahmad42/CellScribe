from typing import Any, TypedDict


class AgentState(TypedDict, total=False):
    email_type: str
    confidence_pct: int
    outcome: str
    plan: list[dict[str, Any]]
    facts: list[dict[str, Any]]
    text: str
    check: dict[str, Any]
    subject: str
    list_id: str


# What the graph carries between nodes and into each checkpoint: plain values only, no email text.
