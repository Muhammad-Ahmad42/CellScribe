from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs import repository as queue
from cellscribe.modules.agent import announce, audit, repository
from cellscribe.modules.agent.classify import Classification
from cellscribe.modules.agent.question import pattern_of
from cellscribe.modules.agent.question_jobs import KIND
from cellscribe.modules.agent.types import RunRow

OUTCOME = "asked"


async def start(session: AsyncSession, run: RunRow, found: Classification, info: dict[str, object]) -> None:
    ask = pattern_of(found)
    offered = [each for each in (ask.leading, ask.second) if each is not None]
    move = repository.Move(
        "clarifying", email_type=found.email_type, classification={**info, "offered": offered}
    )
    await repository.move(session, run.id, move)
    payload = {"run_id": str(run.id), "pattern": ask.pattern, "leading": ask.leading, "second": ask.second}
    await queue.enqueue(session, KIND, payload, f"{KIND}:{run.id}")
    detail: dict[str, object] = {"pattern": ask.pattern, "types": [ask.leading, ask.second]}
    target = f"agent.agent_run:{run.id}"
    await audit.record(session, run.id, "agent_run.classified", target, info)
    await audit.record(session, run.id, "agent_run.question_queued", target, detail)
    await announce.run_updated(session, run.id)


# Starts the clarifying question: the run waits in clarifying and the send job is queued with it.
