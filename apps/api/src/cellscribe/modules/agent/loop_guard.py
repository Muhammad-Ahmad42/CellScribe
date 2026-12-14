from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import announce, audit, repository
from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.types import RunRow

CODE = "loop_guard"


async def close_if_automatic(session: AsyncSession, ports: Ports, run: RunRow) -> bool:
    inbound = await ports.inbox.read(session, run.message_id)
    if inbound is None or not inbound.automatic:
        return False
    await repository.move(session, run.id, repository.Move("closed", outcome=CODE, finished=True))
    detail: dict[str, object] = {"code": CODE}
    await audit.record(session, run.id, "agent_run.loop_guard", f"agent.agent_run:{run.id}", detail)
    await announce.run_updated(session, run.id)
    return True


# The loop guard at the start: an automatic message closes its run before any model call.
