from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import audit, repository
from cellscribe.modules.workflow import service as workflow

COMPLAINT = "complaint"
REPLY_KIND = "complaint_reply"


def reply_kind(email_type: str | None) -> str:
    return REPLY_KIND if email_type == COMPLAINT else "reply"


def subject_type(kind: str) -> str:
    return REPLY_KIND if kind == REPLY_KIND else "reply"


async def assign(session: AsyncSession, run_id: UUID) -> UUID | None:
    care_agent = await workflow.next_care_agent(session)
    if care_agent is None:
        return None
    await repository.set_assignee(session, run_id, care_agent)
    detail: dict[str, object] = {"assignee": str(care_agent)}
    await audit.record(session, run_id, "complaint.assigned", f"agent.agent_run:{run_id}", detail)
    return care_agent


# The complaint flow's rules: its reply kind and subject type, and the care agent the rota names (P67).
