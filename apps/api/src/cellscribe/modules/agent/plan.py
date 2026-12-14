import json
from datetime import date, timedelta
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

ALLOWED_TOOLS = {
    "kpi_report": ("rank_worst_cells",),
    "analysis_request": ("rank_worst_cells", "explain_cell", "kpi_trend"),
    "complaint": ("explain_cell", "kpi_trend"),
}
Tool = Literal["rank_worst_cells", "explain_cell", "kpi_trend"]
MAX_STEPS = 6
PLAN_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "steps": {
            "type": "array",
            "maxItems": MAX_STEPS,
            "items": {
                "type": "object",
                "properties": {
                    "tool": {"type": "string", "enum": ["rank_worst_cells", "explain_cell", "kpi_trend"]},
                    "day": {"type": "string"},
                    "cell_id": {"type": "integer"},
                    "slot": {"type": "integer"},
                    "limit": {"type": "integer"},
                },
                "required": ["tool"],
            },
        }
    },
    "required": ["steps"],
}


class Step(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    tool: Tool
    day: date | None = None
    cell_id: int | None = Field(default=None, ge=1)
    slot: int | None = Field(default=None, ge=1)
    limit: int = Field(default=5, ge=1, le=20)
    days: int = Field(default=7, ge=1, le=30)


class Plan(BaseModel):
    model_config = ConfigDict(extra="forbid")

    steps: list[Step] = Field(max_length=MAX_STEPS)


def default_plan(email_type: str, received: date) -> list[Step]:
    if email_type in ("kpi_report", "analysis_request"):
        return [Step(tool="rank_worst_cells", day=received - timedelta(days=1))]
    return []


def _complete(step: Step, received: date) -> Step | None:
    if step.tool == "rank_worst_cells":
        return step.model_copy(update={"day": step.day or received - timedelta(days=1)})
    if step.tool == "explain_cell" and step.cell_id is not None:
        return step.model_copy(update={"day": step.day or received - timedelta(days=1)})
    if step.tool == "kpi_trend" and step.cell_id is not None and step.slot is not None:
        return step
    return None


def checked_plan(raw: str | None, email_type: str, received: date, limit: int) -> list[Step]:
    try:
        steps = Plan.model_validate(json.loads(raw or "")).steps
    except (ValueError, ValidationError):
        return default_plan(email_type, received)
    allowed = ALLOWED_TOOLS.get(email_type, ())
    if any(step.tool not in allowed for step in steps):
        return default_plan(email_type, received)
    done = [found for step in steps if (found := _complete(step, received)) is not None]
    return done[:limit] or default_plan(email_type, received)


# The plan the model proposes, validated: allowed tools per type, IDs and enums only, a fixed step cap.
