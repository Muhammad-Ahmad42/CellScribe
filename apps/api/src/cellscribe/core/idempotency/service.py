import hmac
from collections.abc import Awaitable, Callable, Mapping
from dataclasses import dataclass, field
from typing import Annotated
from uuid import UUID

from fastapi import Header, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency import repository
from cellscribe.core.idempotency.body import bounded_body
from cellscribe.core.idempotency.hashing import request_hash
from cellscribe.core.problems import KEY_REUSED, UNAVAILABLE, ProblemError
from cellscribe.core.tenancy import open_transaction

REPLAYED_HEADER = "Idempotent-Replayed"
KEPT_HEADERS = frozenset({"etag", "location", "content-location"})
REUSED_DETAIL = "This key was already used for a different request. Make a new key for a new action."


@dataclass(frozen=True)
class RequestKey:
    key: str
    request_hash: bytes


@dataclass(frozen=True)
class Answer:
    status: int
    content: BaseModel
    headers: Mapping[str, str] = field(default_factory=dict)


async def request_key(
    request: Request,
    key: Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=255)],
) -> RequestKey:
    body = await bounded_body(request)
    found = request_hash(
        request.method, request.url.path, request.url.query, body, request.headers.get("content-type")
    )
    return RequestKey(key, found)


def kept(headers: Mapping[str, str]) -> dict[str, str]:
    return {name: value for name, value in headers.items() if name.lower() in KEPT_HEADERS}


def replay(stored: repository.StoredAnswer, asked: RequestKey) -> JSONResponse:
    if not hmac.compare_digest(stored.request_hash, asked.request_hash):
        raise ProblemError(KEY_REUSED, REUSED_DETAIL)
    if stored.status is None:
        raise ProblemError(UNAVAILABLE, headers={"Retry-After": "1"})
    headers = {**stored.headers, REPLAYED_HEADER: "true"}
    return JSONResponse(stored.body, status_code=stored.status, headers=headers)


async def run_once(
    context: WorkspaceContext, asked: RequestKey, work: Callable[[AsyncSession], Awaitable[Answer]]
) -> JSONResponse:
    async with context.transaction() as session:
        return await claim_and_work(session, asked, work, person=False)


async def run_once_as_person(
    sessions: async_sessionmaker[AsyncSession],
    user_id: UUID,
    asked: RequestKey,
    work: Callable[[AsyncSession], Awaitable[Answer]],
    *,
    workspace_id: UUID | None = None,
) -> JSONResponse:
    async with open_transaction(sessions, workspace_id=workspace_id, user_id=user_id) as session:
        return await claim_and_work(session, asked, work, person=True)


async def claim_and_work(
    session: AsyncSession,
    asked: RequestKey,
    work: Callable[[AsyncSession], Awaitable[Answer]],
    *,
    person: bool,
) -> JSONResponse:
    stored = await repository.claim(session, asked.key, asked.request_hash, person=person)
    if stored is not None:
        return replay(stored, asked)
    answer = await work(session)
    body = answer.content.model_dump(mode="json", by_alias=True)
    headers = kept(answer.headers)
    await repository.store(session, asked.key, (answer.status, headers, body), person=person)
    return JSONResponse(body, status_code=answer.status, headers=headers)


# Idempotent POSTs: key and request hash claimed in the work's own transaction, per workspace or person.
