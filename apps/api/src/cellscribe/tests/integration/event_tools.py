import asyncio
import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from uuid import UUID

import httpx2
import uvicorn
from fastapi import FastAPI

from cellscribe.core.access.runtime import AccessRuntime, build_runtime
from cellscribe.core.config import Settings
from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.events.broadcaster import Broadcaster
from cellscribe.core.events.listener import EventsRuntime, listen_conninfo
from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.events.timing import EventTiming
from cellscribe.core.tenancy import open_transaction
from cellscribe.main import create_app
from cellscribe.tests.integration.access_app import login
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.tokens import SETTINGS, KeyServer, SigningKey

FAST = EventTiming(
    heartbeat_seconds=0.3,
    membership_check_seconds=30.0,
    poll_seconds=0.2,
    queue_size=5,
    listen_retry_seconds=0.2,
)


def stream_app(database: Database, key: SigningKey, timing: EventTiming = FAST) -> FastAPI:
    def load() -> AccessRuntime:
        engine = create_database_engine(login(database), pool_size=4, max_overflow=0)
        return build_runtime(SETTINGS, engine, KeyServer([key]).transport())

    app = create_app(Settings(environment="test", trusted_forwarders=()), load)
    app.state.event_timing = timing
    return app


@asynccontextmanager
async def serving(app: FastAPI) -> AsyncIterator[httpx2.AsyncClient]:
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=0, log_level="warning"))
    task = asyncio.create_task(server.serve())
    for _ in range(500):
        if server.started:
            break
        await asyncio.sleep(0.02)
    port = server.servers[0].sockets[0].getsockname()[1]
    try:
        async with httpx2.AsyncClient(base_url=f"http://127.0.0.1:{port}", timeout=10) as client:
            yield client
    finally:
        server.should_exit = True
        server.force_exit = True
        await task


@asynccontextmanager
async def broadcasting(database: Database, timing: EventTiming = FAST) -> AsyncIterator[Broadcaster]:
    async with sessions(database) as pool:
        broadcaster = Broadcaster(pool, timing)
        events = EventsRuntime(broadcaster, listen_conninfo(database.url("cs_app")))
        events.start()
        try:
            yield broadcaster
        finally:
            await events.stop()


async def append(
    database: Database, workspace: UUID, resource: str, user: UUID | None = None, kind: str = "job"
) -> None:
    event_type = {"job": EventType.JOB_PROGRESS, "notification": EventType.NOTIFICATION_CREATED}.get(
        kind, EventType.MEMBERSHIP_CHANGED
    )
    async with (
        sessions(database) as pool,
        open_transaction(pool, workspace_id=workspace, user_id=None) as session,
    ):
        await append_event(session, OutboxEvent(event_type, kind, resource, user_id=user))


@dataclass
class Message:
    id: str | None
    data: dict[str, object]


class SseReader:
    def __init__(self, response: httpx2.Response) -> None:
        self.lines = response.aiter_lines()
        self.comments = 0

    async def _message(self) -> Message | None:
        found: dict[str, str] = {}
        async for line in self.lines:
            if line.startswith(":"):
                self.comments += 1
            elif line == "" and "data" in found:
                return Message(found.get("id"), json.loads(found["data"]))
            elif ":" in line:
                name, _, value = line.partition(":")
                found[name] = value.removeprefix(" ")
        return None

    async def next(self, seconds: float = 3.0) -> Message | None:
        async with asyncio.timeout(seconds):
            return await self._message()


# Event test helpers: an app served by uvicorn, a running broadcaster, an outbox writer and an SSE reader.
