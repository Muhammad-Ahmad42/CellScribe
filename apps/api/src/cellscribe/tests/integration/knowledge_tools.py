import asyncio
import json
from collections.abc import AsyncIterable, AsyncIterator, Awaitable, Callable, Sequence
from contextlib import AbstractAsyncContextManager
from datetime import timedelta
from decimal import Decimal
from typing import Any, cast
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.membership import FlagOverrides
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.model_gateway.scripted import ScriptedGateway
from cellscribe.integrations.model_gateway.settings import ModelSettings, Price
from cellscribe.integrations.model_gateway.types import ModelReply
from cellscribe.integrations.scanner.verdicts import CLEAN, ScanResult
from cellscribe.integrations.storage.interface import ObjectMissingError
from cellscribe.integrations.storage.keys import StorageKey
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE, LazyRuntime, ModelRuntime
from cellscribe.modules.knowledge.jobs import KINDS
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.analysis_tools import today
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import work_once

DAY = today() - timedelta(days=2)
CAPS = frozenset({Capability.QUESTIONS_ASK, Capability.KNOWLEDGE_READ, Capability.KNOWLEDGE_MANAGE})


class MemoryStorage:
    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}

    async def put(self, key: StorageKey, data: bytes, *, overwrite: bool = False) -> None:
        self.objects[key.value] = data

    async def put_stream(
        self, key: StorageKey, chunks: AsyncIterable[bytes], *, overwrite: bool = False
    ) -> int:
        self.objects[key.value] = b"".join([each async for each in chunks])
        return len(self.objects[key.value])

    async def get(self, key: StorageKey) -> bytes:
        if key.value not in self.objects:
            raise ObjectMissingError(key.value)
        return self.objects[key.value]

    async def exists(self, key: StorageKey) -> bool:
        return key.value in self.objects

    def chunks(self, key: StorageKey) -> AsyncIterator[bytes]:
        async def walk() -> AsyncIterator[bytes]:
            yield self.objects[key.value]

        return walk()

    async def delete(self, key: StorageKey) -> None:
        self.objects.pop(key.value, None)


class CleanScanner:
    async def scan(self, chunks: AsyncIterable[bytes]) -> ScanResult:
        async for _ in chunks:
            pass
        return CLEAN


class Ctx:
    def __init__(self, pool: async_sessionmaker[AsyncSession], workspace: UUID, user: UUID) -> None:
        self.sessions, self.workspace_id, self.user_id = pool, workspace, user
        self.capabilities = CAPS
        self.overrides = FlagOverrides(workspace={"ask": True, "knowledge_base": True})

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.sessions, workspace_id=self.workspace_id, user_id=self.user_id)


class Fixed(LazyRuntime):
    def __init__(self, runtime: ModelRuntime) -> None:
        super().__init__({})
        self._runtime = runtime


def runtime_of(gateway: ScriptedGateway) -> Fixed:
    settings = ModelSettings(
        mode="scripted", primary="m", prices={"m": Price(input=Decimal(1), output=Decimal(1))}, currency="USD"
    )
    return Fixed(ModelRuntime(gateway, settings))


def registry() -> JobRegistry:
    found = JobRegistry()
    for kind in KINDS:
        found.register(kind)
    return found


def replies_of(*segments: list[dict[str, str]]) -> list[ModelReply]:
    return [ModelReply(json.dumps({"segments": each}), 120, 30, "m", None, 5) for each in segments]


def gateway_with(*segments: list[dict[str, str]]) -> ScriptedGateway:
    return ScriptedGateway(replies_of(*segments), model="m")


def member_of(database: Database, workspace: UUID) -> UUID:
    with database.admin() as admin:
        found = seed.user(admin)
        seed.member(admin, workspace, found)
    return found


async def drain_all(database: Database, services: dict[str, object], limit: int = 20) -> int:
    ran = 0
    while ran < limit and await work_once(database, registry(), services=services):
        ran += 1
    return ran


def services_of(storage: MemoryStorage, lazy: LazyRuntime) -> dict[str, object]:
    return {STORAGE_SERVICE: storage, "scanner": CleanScanner(), MODEL_SERVICE: lazy}


def drain(database: Database, services: dict[str, object]) -> int:
    return asyncio.run(drain_all(database, services))


def with_context[T](
    database: Database, workspace: UUID, user: UUID, work: Callable[[WorkspaceContext], Awaitable[T]]
) -> T:
    async def scenario() -> T:
        async with sessions(database) as pool:
            return await work(cast(WorkspaceContext, Ctx(pool, workspace, user)))

    return asyncio.run(scenario())


def body_of(response: JSONResponse) -> dict[str, Any]:
    found = json.loads(bytes(response.body))
    assert isinstance(found, dict)
    return found


def rows(database: Database, statement: str, params: Sequence[object]) -> list[tuple[Any, ...]]:
    with database.admin() as admin:
        return [tuple(each) for each in admin.execute(statement, params).fetchall()]


# Helpers for the knowledge tests: memory storage, a clean scanner, a context, a scripted model, a job pass.
