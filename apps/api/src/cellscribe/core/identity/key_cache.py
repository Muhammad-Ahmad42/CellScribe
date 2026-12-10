import asyncio
import logging
import time
from collections.abc import Callable

import httpx2
from jwt import PyJWK

from cellscribe.core.identity.key_set import KeySetError, parse_key_set

logger = logging.getLogger("cellscribe.identity")

FETCH_TIMEOUT_SECONDS = 3.0
MIN_REFETCH_SECONDS = 30.0
STALE_GRACE_SECONDS = 600.0
MAX_BODY_BYTES = 65_536


class KeyCache:
    def __init__(
        self,
        url: str,
        client: httpx2.AsyncClient,
        lifetime_seconds: float,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.url = url
        self.client = client
        self.lifetime = lifetime_seconds
        self.clock = clock
        self.keys: dict[str, PyJWK] = {}
        self.fetched_at: float | None = None
        self.attempted_at: float | None = None
        self.lock = asyncio.Lock()

    async def key_for(self, kid: str) -> PyJWK | None:
        if self.is_expired() and self.may_fetch():
            await self.refresh()
        if kid not in self.keys and self.may_fetch():
            await self.refresh()
        if self.is_too_stale():
            return None
        return self.keys.get(kid)

    def is_expired(self) -> bool:
        return self.fetched_at is None or self.clock() - self.fetched_at >= self.lifetime

    def is_too_stale(self) -> bool:
        return self.fetched_at is None or self.clock() - self.fetched_at > self.lifetime + STALE_GRACE_SECONDS

    def may_fetch(self) -> bool:
        return self.attempted_at is None or self.clock() - self.attempted_at >= MIN_REFETCH_SECONDS

    async def refresh(self) -> None:
        async with self.lock:
            if not self.may_fetch():
                return
            self.attempted_at = self.clock()
            try:
                self.keys = parse_key_set(await self.download())
                self.fetched_at = self.clock()
            except (httpx2.HTTPError, KeySetError) as error:
                logger.warning("key set fetch failed: %s", type(error).__name__)

    async def download(self) -> bytes:
        body = bytearray()
        async with self.client.stream("GET", self.url, timeout=FETCH_TIMEOUT_SECONDS) as response:
            if response.status_code != 200:
                raise KeySetError(f"the key set answered {response.status_code}")
            async for chunk in response.aiter_bytes():
                body.extend(chunk)
                if len(body) > MAX_BODY_BYTES:
                    raise KeySetError("the key set is too large")
        return bytes(body)


# Caches the issuer's signing keys from the configured address only: one rate-limited refetch, stale grace.
