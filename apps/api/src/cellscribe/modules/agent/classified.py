from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import audit, complaint_flow, notify, repository
from cellscribe.modules.agent.release import Verdict


@dataclass(frozen=True)
class Classified:
    run_id: UUID
    message_id: UUID
    kind: str
    info: dict[str, object]


async def settle(session: AsyncSession, found: Classified, verdict: Verdict) -> None:
    run_id = found.run_id
    state = "planning" if verdict.approve else "closed"
    move = repository.Move(state, None, verdict.code, not verdict.approve, found.kind, found.info)
    await repository.move(session, run_id, move)
    await audit.record(session, run_id, "agent_run.classified", f"agent.agent_run:{run_id}", found.info)
    if verdict.approve and found.kind == complaint_flow.COMPLAINT:
        await complaint_flow.assign(session, run_id)
    if verdict.code in notify.HAND_OVER_CODES:
        await notify.hand_over(session, found.message_id, found.kind)


# The classify node's outcome: the run's move and audit, the complaint's care agent, or a hand-over notice.
