from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.agent.schemas import Strict
from cellscribe.modules.agent.schemas_emails import Autonomy, EmailState


class AgentRun(Strict):
    id: UUID
    email_id: UUID
    attempt: int = Field(ge=1)
    state: str
    waiting_on: Literal["approval", "jobs", "care_agent"] | None
    status: EmailState
    state_detail: dict[str, object]
    autonomy: Autonomy
    classification: dict[str, object]
    fields: dict[str, object] | None
    tool_calls: list[dict[str, object]]
    draft: dict[str, object] | None
    release: dict[str, object] | None
    delivery: dict[str, object]
    steps: list[dict[str, object]]
    analysis_run: dict[str, object] | None
    budgets: dict[str, object]
    versions: dict[str, str]
    started_at: datetime
    finished_at: datetime | None
    partial: dict[str, object] | None
    allowed_actions: list[Literal["rerun"]]
    withheld_actions: list[dict[str, object]]


# The agent run's body for F3, as the contract names it.
