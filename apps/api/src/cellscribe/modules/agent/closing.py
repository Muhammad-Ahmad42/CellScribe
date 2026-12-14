from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import announce, audit, repository


async def end(session: AsyncSession, run_id: UUID, state: str, code: str, action: str) -> bool:
    moved = await repository.move(session, run_id, repository.Move(state, outcome=code, finished=True))
    if moved:
        detail: dict[str, object] = {"code": code}
        await audit.record(session, run_id, action, f"agent.agent_run:{run_id}", detail)
        await announce.run_updated(session, run_id)
    return moved


# Ends a run in one place: the state change, its audit event and the live event travel together.
