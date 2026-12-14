import os
from collections.abc import Callable, Mapping
from dataclasses import dataclass, replace
from datetime import UTC, datetime

import httpx2
from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

from cellscribe.core.db.engine import create_database_engine, session_factory
from cellscribe.core.db.settings import DatabaseSettings, load_database_settings, password_variable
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
    support_engine: AsyncEngine | None = None

    @property
    def support_sessions(self) -> async_sessionmaker[AsyncSession] | None:
        return None if self.support_engine is None else session_factory(self.support_engine)

    async def close(self) -> None:
        await self.http.aclose()
        await self.engine.dispose()
        if self.support_engine is not None:
            await self.support_engine.dispose()


def build_runtime(
    identity: IdentitySettings,
    engine: AsyncEngine,
    transport: httpx2.AsyncBaseTransport | None = None,
) -> AccessRuntime:
    http = httpx2.AsyncClient(transport=transport, follow_redirects=False, trust_env=False)
    keys = KeyCache(identity.jwks_url, http, identity.jwks_cache_seconds)
    return AccessRuntime(identity, TokenVerifier(identity, keys), engine, session_factory(engine), http)


def load_runtime(environ: Mapping[str, str] | None = None) -> AccessRuntime:
    source = os.environ if environ is None else environ
    database: DatabaseSettings = load_database_settings("app", source)
    built = build_runtime(load_identity_settings(source), create_database_engine(database))
    if source.get(password_variable("support")):
        support = create_database_engine(
            load_database_settings("support", source), pool_size=3, max_overflow=2
        )
        return replace(built, support_engine=support)
    return built


def runtime_of(request: Request) -> AccessRuntime:
    found = getattr(request.app.state, "runtime", None)
    if not isinstance(found, AccessRuntime):
        raise ProblemError(UNAVAILABLE)
    return found


# The access runtime: identity settings, the token verifier, the cs_app pool and the key set client.
