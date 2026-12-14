import hashlib
import re
import secrets
from collections.abc import Awaitable, Callable
from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header, Request
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.origin import origin_address
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.identity.bearer import unauthenticated
from cellscribe.core.problems import FORBIDDEN, RATE_LIMITED, ProblemError
from cellscribe.core.rate_limits import Rule, take
from cellscribe.core.tenancy import open_transaction

PREFIX = "cs_"
KEY_BEARER = re.compile(r"^Bearer (cs_[A-Za-z0-9_-]{43})$", re.IGNORECASE)
API_KEY_CALLS = Rule("api_key_call", 300, 60)
LOOKUP = text("SELECT workspace_id, key_id, scopes, state FROM core.api_key_lookup(:hash)")


def new_secret() -> str:
    return PREFIX + secrets.token_urlsafe(32)


def secret_hash(secret: str) -> bytes:
    return hashlib.sha256(secret.encode("ascii")).digest()


@dataclass(frozen=True)
class ApiKeyCaller:
    key_id: UUID
    workspace_id: UUID
    scopes: frozenset[str]
    sessions: async_sessionmaker[AsyncSession]

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.sessions, workspace_id=self.workspace_id, user_id=None)


async def api_key_caller(
    request: Request, authorization: Annotated[str | None, Header(include_in_schema=False)] = None
) -> ApiKeyCaller:
    found = KEY_BEARER.match(authorization or "")
    if found is None:
        raise unauthenticated()
    sessions = runtime_of(request).sessions
    async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
        verdict = await take(session, API_KEY_CALLS, origin_address(request))
        row = (
            (await session.execute(LOOKUP, {"hash": secret_hash(found.group(1))})).first()
            if verdict.allowed
            else None
        )
    if not verdict.allowed:
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(verdict.retry_after)})
    if row is None or row.state != "active":
        raise unauthenticated()
    return ApiKeyCaller(row.key_id, row.workspace_id, frozenset(row.scopes), sessions)


def require_scope(scope: str) -> Callable[[ApiKeyCaller], Awaitable[ApiKeyCaller]]:
    async def check(caller: Annotated[ApiKeyCaller, Depends(api_key_caller)]) -> ApiKeyCaller:
        if scope not in caller.scopes:
            raise ProblemError(FORBIDDEN, "This key does not have the scope this needs.")
        return caller

    return check


# The integration key check beside the user and device tokens: definer lookup by hash, then scope.
