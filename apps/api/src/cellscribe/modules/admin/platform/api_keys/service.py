from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from fastapi.responses import JSONResponse

from cellscribe.core.access.api_key import new_secret, secret_hash
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency import repository as keys
from cellscribe.core.idempotency.service import RequestKey, replay
from cellscribe.core.ids import uuid7
from cellscribe.core.names import name_error, refuse_any
from cellscribe.core.problems import NOT_FOUND, FieldError, ProblemError
from cellscribe.modules.admin.organisations import cursor
from cellscribe.modules.admin.organisations.shared import PersonRef
from cellscribe.modules.admin.platform import audit
from cellscribe.modules.admin.platform.api_keys import repository
from cellscribe.modules.admin.platform.api_keys.repository import KeyRow
from cellscribe.modules.admin.platform.api_keys.schemas import (
    ApiKey,
    ApiKeyCreate,
    ApiKeyCreated,
    ApiKeyPage,
)
from cellscribe.modules.admin.platform.api_keys.scopes import LABELS, MAX_EXPIRY_DAYS, words

CURSOR_KEYS = frozenset({"at", "id"})
FORMER_MEMBER = "Former member"
NO_STORE = {"Cache-Control": "no-store"}


def view(row: KeyRow, names: dict[UUID, str]) -> ApiKey:
    who = (
        None
        if row.created_by is None
        else PersonRef(id=row.created_by, name=names.get(row.created_by) or FORMER_MEMBER)
    )
    return ApiKey(
        id=row.id,
        name=row.name,
        scopes=words(row.scopes),
        expires_at=row.expires_at or row.created_at,
        state="expired" if row.expired else "active",
        created_by=who,
        created_at=row.created_at,
        allowed_actions=["revoke"],
        withheld_actions=[],
    )


def refused(pointer: str, detail: str) -> FieldError:
    return FieldError(pointer=pointer, detail=detail)


def check_create(body: ApiKeyCreate, today: date) -> None:
    problems = [name_error("/name", body.name)]
    unknown = [each for each in body.scopes if each not in LABELS]
    if unknown or len(set(body.scopes)) != len(body.scopes):
        problems.append(refused("/scopes", "Choose scopes from the list, each once."))
    if not today < body.expires_on <= today + timedelta(days=MAX_EXPIRY_DAYS):
        problems.append(refused("/expires_on", "Choose an expiry date after today."))
    refuse_any(problems)


async def create(context: WorkspaceContext, asked: RequestKey, body: ApiKeyCreate) -> JSONResponse:
    check_create(body, datetime.now(UTC).date())
    secret = new_secret()
    key_id = uuid7()
    expires = datetime.combine(body.expires_on, datetime.min.time(), tzinfo=UTC)
    async with context.transaction() as session:
        stored = await keys.claim(session, asked.key, asked.request_hash)
        if stored is not None:
            return replay(stored, asked)
        values = {
            "id": key_id,
            "name": body.name,
            "prefix": secret[:8],
            "hash": secret_hash(secret),
            "scopes": body.scopes,
            "expires": expires,
        }
        await repository.insert(session, values)
        row = await repository.one(session, key_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        names = await repository.member_names(session)
        detail = {"key_id": str(key_id), "name": body.name, "scopes": body.scopes}
        await audit.workspace_event(session, "api_key.created", f"core.api_key:{key_id}", detail)
        made = view(row, names)
        kept = ApiKeyCreated(key=made, secret=None)
        await keys.store(session, asked.key, (201, {}, kept.model_dump(mode="json")))
    shown = ApiKeyCreated(key=made, secret=secret)
    return JSONResponse(shown.model_dump(mode="json"), status_code=201, headers=NO_STORE)


def start_of(after: str | None) -> tuple[datetime, UUID] | None:
    found = cursor.decode(after, CURSOR_KEYS)
    if found is None:
        return None
    try:
        return datetime.fromisoformat(found["at"]), UUID(found["id"])
    except ValueError as error:
        raise cursor.refused() from error


async def list_keys(context: WorkspaceContext, after: str | None, limit: int) -> ApiKeyPage:
    start = start_of(after)
    async with context.transaction() as session:
        rows = await repository.page(session, start, limit + 1)
        names = await repository.member_names(session)
    shown = rows[:limit]
    more = len(rows) > limit
    last = shown[-1] if more else None
    token = None if last is None else cursor.encode({"at": last.created_at.isoformat(), "id": str(last.id)})
    return ApiKeyPage(
        data=[view(row, names) for row in shown],
        next_cursor=token,
        allowed_actions=["create"],
        withheld_actions=[],
    )


async def revoke(context: WorkspaceContext, key_id: UUID) -> None:
    async with context.transaction() as session:
        if not await repository.revoke(session, key_id):
            raise ProblemError(NOT_FOUND)
        await audit.workspace_event(
            session, "api_key.revoked", f"core.api_key:{key_id}", {"key_id": str(key_id)}
        )


# J15's key rules: checks before the secret is drawn, the hash alone stored, a replay without the value.
