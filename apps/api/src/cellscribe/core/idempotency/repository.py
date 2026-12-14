from collections.abc import Mapping
from dataclasses import dataclass
from typing import cast

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

EXPIRE = text(
    "DELETE FROM core.idempotency WHERE key = :key AND user_id IS NOT DISTINCT FROM core.current_user_id() "
    "AND workspace_id IS NOT DISTINCT FROM CASE WHEN CAST(:person AS boolean) THEN NULL "
    "ELSE core.current_workspace() END AND created_at < now() - interval '24 hours'"
)
CLAIM = text(
    "INSERT INTO core.idempotency (workspace_id, key, user_id, request_hash) "
    "VALUES (CASE WHEN CAST(:person AS boolean) THEN NULL ELSE core.current_workspace() END, :key, "
    "core.current_user_id(), :hash) ON CONFLICT ON CONSTRAINT idempotency_scope DO NOTHING RETURNING true"
)
STORED = text(
    "SELECT request_hash, status, headers, body FROM core.idempotency "
    "WHERE key = :key AND user_id IS NOT DISTINCT FROM core.current_user_id() "
    "AND workspace_id IS NOT DISTINCT FROM CASE WHEN CAST(:person AS boolean) THEN NULL "
    "ELSE core.current_workspace() END"
)
STORE = text(
    "UPDATE core.idempotency SET status = :status, headers = :headers, body = :body "
    "WHERE key = :key AND user_id IS NOT DISTINCT FROM core.current_user_id() "
    "AND workspace_id IS NOT DISTINCT FROM CASE WHEN CAST(:person AS boolean) THEN NULL "
    "ELSE core.current_workspace() END"
).bindparams(bindparam("headers", type_=JSONB()), bindparam("body", type_=JSONB()))


@dataclass(frozen=True)
class StoredAnswer:
    request_hash: bytes
    status: int | None
    headers: Mapping[str, str]
    body: object


async def claim(
    session: AsyncSession, key: str, request_hash: bytes, *, person: bool = False
) -> StoredAnswer | None:
    await session.execute(EXPIRE, {"key": key, "person": person})
    if await session.scalar(CLAIM, {"key": key, "hash": request_hash, "person": person}):
        return None
    row = (await session.execute(STORED, {"key": key, "person": person})).one()
    headers = cast(dict[str, str], row.headers) if isinstance(row.headers, dict) else {}
    status = None if row.status is None else int(row.status)
    return StoredAnswer(bytes(row.request_hash), status, headers, row.body)


async def store(
    session: AsyncSession,
    key: str,
    answer: tuple[int, Mapping[str, str], object],
    *,
    person: bool = False,
) -> None:
    status, headers, body = answer
    values = {"key": key, "status": status, "headers": dict(headers), "body": body, "person": person}
    await session.execute(STORE, values)


# The request keys of core.idempotency, per workspace or person and user: claim, read the answer, store it.
