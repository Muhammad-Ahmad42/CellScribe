import time
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any, Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.jobs.context import JobDeferredError
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.agent import prompts
from cellscribe.modules.agent.graph import budget
from cellscribe.modules.agent.graph.budget import Spent
from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.types import Inbound, RunRow, Settings
from cellscribe.modules.ai.service import (
    BudgetHeldError,
    BudgetStoppedError,
    CallRequest,
    LazyRuntime,
    metered_call,
)


class AgentStoppedError(Exception):
    pass


@dataclass
class Deps:
    sessions: async_sessionmaker[AsyncSession]
    workspace_id: UUID
    runtime: LazyRuntime
    ports: Ports
    run: RunRow
    settings: Settings
    step: Callable[[str], Awaitable[None]]
    loaded: Inbound | None = None
    spent: Spent = field(default_factory=lambda: Spent(time.monotonic()))

    @asynccontextmanager
    async def tx(self) -> AsyncIterator[AsyncSession]:
        async with open_transaction(self.sessions, workspace_id=self.workspace_id, user_id=None) as session:
            yield session

    async def inbound(self) -> Inbound:
        if self.loaded is None:
            async with self.tx() as session:
                found = await self.ports.inbox.read(session, self.run.message_id)
            if found is None:
                raise AgentStoppedError
            self.loaded = found
        return self.loaded


@dataclass(frozen=True)
class Question:
    purpose: Literal["classify", "plan", "draft"]
    system: str
    prompt: str
    schema: dict[str, Any]
    packet_hash: str = "none"
    packet_id: UUID | None = None
    holdable: bool = False


async def ask(deps: Deps, question: Question) -> str | None:
    request = CallRequest(
        question.purpose,
        question.holdable,
        question.packet_hash,
        prompts.PROMPT_VERSION,
        question.system,
        question.prompt,
        question.schema,
        question.packet_id,
        agent_run_id=deps.run.id,
    )
    over = budget.exceeded(deps.settings, deps.spent, time.monotonic(), question.system, question.prompt)
    if over is not None:
        raise AgentStoppedError(over)
    try:
        result = await metered_call(deps.sessions, deps.runtime.get(), deps.workspace_id, request)
    except BudgetHeldError as held:
        raise JobDeferredError(int((held.resets_at - datetime.now(UTC)).total_seconds()) + 1) from held
    except BudgetStoppedError as stopped:
        raise AgentStoppedError from stopped
    deps.spent.tokens_out += budget.tokens_of(result.output or "")
    return result.output if result.outcome == "ok" else None


# What a node needs: sessions, the model runtime, the ports and the run, and the one way to ask the model.
