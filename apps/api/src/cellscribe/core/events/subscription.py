import asyncio
import contextlib
from typing import Literal
from uuid import UUID

from cellscribe.core.events.frames import OutboxRow

Ended = Literal["dropped", "closed"]


class Subscription:
    def __init__(self, workspace_id: UUID, user_id: UUID, size: int) -> None:
        self.workspace_id = workspace_id
        self.user_id = user_id
        self.ended: Ended | None = None
        self._queue: asyncio.Queue[OutboxRow | None] = asyncio.Queue(maxsize=size + 1)
        self._size = size

    def wants(self, row: OutboxRow) -> bool:
        return row.user_id is None or row.user_id == self.user_id

    def offer(self, row: OutboxRow) -> bool:
        if self.ended is not None:
            return False
        if self._queue.qsize() >= self._size:
            self.end("dropped")
            return False
        self._queue.put_nowait(row)
        return True

    def end(self, reason: Ended) -> None:
        if self.ended is not None:
            return
        self.ended = reason
        while not self._queue.empty():
            self._queue.get_nowait()
        self._queue.put_nowait(None)

    async def next(self, wait_seconds: float) -> OutboxRow | None:
        with contextlib.suppress(TimeoutError):
            async with asyncio.timeout(max(wait_seconds, 0.0)):
                return await self._queue.get()
        return None


# One open stream's bounded queue: a slow reader is dropped, never waited for, and told so by its queue.
