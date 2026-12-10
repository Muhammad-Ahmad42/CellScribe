from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import UTC, datetime

import httpx2
from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

from cellscribe.core.db.engine import create_database_engine, session_factory
from cellscribe.core.db.settings import DatabaseSettings, load_database_settings
from cellscribe.core.identity.key_cache import KeyCache
from cellscribe.core.identity.settings import IdentitySettings, load_identity_settings
from cellscribe.core.identity.verify import TokenVerifier
from cellscribe.core.problems import UNAVAILABLE, ProblemError


def utc_now() -> datetime:
    return datetime.now(UTC)


@dataclass(frozen=True)
class AccessRuntime:
    identity: IdentitySettings
    verifier: TokenVerifier
    engine: AsyncEngine
    sessions: async_sessionmaker[AsyncSession]
    http: httpx2.AsyncClient
    clock: Callable[[], datetime] = utc_now

    async def close(self) -> None:
        await self.http.aclose()
        await self.engine.dispose()


def build_runtime(
    identity: IdentitySettings,
    engine: AsyncEngine,
    transport: httpx2.AsyncBaseTransport | None = None,
) -> AccessRuntime:
    http = httpx2.AsyncClient(transport=transport, follow_redirects=False, trust_env=False)
    keys = KeyCache(identity.jwks_url, http, identity.jwks_cache_seconds)
    return AccessRuntime(identity, TokenVerifier(identity, keys), engine, session_factory(engine), http)


def load_runtime(environ: Mapping[str, str] | None = None) -> AccessRuntime:
    database: DatabaseSettings = load_database_settings("app", environ)
    return build_runtime(load_identity_settings(environ), create_database_engine(database))


def runtime_of(request: Request) -> AccessRuntime:
    found = getattr(request.app.state, "runtime", None)
    if not isinstance(found, AccessRuntime):
        raise ProblemError(UNAVAILABLE)
    return found


# The access runtime: identity settings, the token verifier, the cs_app pool and the key set client.
