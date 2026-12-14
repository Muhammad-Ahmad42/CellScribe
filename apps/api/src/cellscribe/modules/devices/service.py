from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.exc import DBAPIError

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.database_errors import database_cause
from cellscribe.core.idempotency import repository as keys
from cellscribe.core.idempotency.service import RequestKey, replay
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.devices import repository
from cellscribe.modules.devices.codes import code_hash, new_code, normalised
from cellscribe.modules.devices.repository import DeviceRow
from cellscribe.modules.devices.schemas import (
    Device,
    DeviceCodeCreate,
    DeviceCodeIssued,
    DevicePage,
    PersonRef,
    WithheldAction,
)

CODE_LIFE = timedelta(hours=24)
SILENT_AFTER_DAYS = 3
FORMER_MEMBER = "Former member"
NO_STORE = {"Cache-Control": "no-store"}


def withheld(action: str) -> WithheldAction:
    roles = list(required_roles_text(Capability.DEVICES_MANAGE))
    return WithheldAction(
        action="revoke" if action == "revoke" else "issue_code",
        code="missing_capability",
        reason=f"This needs the {' or '.join(roles)} role.",
        required_roles=roles,
    )


def silent_days(row: DeviceRow, now: datetime) -> int | None:
    days = (now - (row.last_used_at or row.enrolled_at)).days
    return days if days >= SILENT_AFTER_DAYS else None


def device_view(row: DeviceRow, names: dict[UUID, str], now: datetime, may_manage: bool) -> Device:
    days = silent_days(row, now)
    return Device(
        id=row.id,
        model=row.model,
        os=row.os_version,
        app_version=row.app_version,
        owner=PersonRef(id=row.user_id, name=names.get(row.user_id) or FORMER_MEMBER),
        enrolled_at=row.enrolled_at,
        last_seen_at=row.last_used_at,
        state="active" if days is None else "silent",
        silent_days=days,
        allowed_actions=["revoke"] if may_manage else [],
        withheld_actions=[] if may_manage else [withheld("revoke")],
    )


def contact_order(row: DeviceRow) -> tuple[bool, datetime, str]:
    seen = row.last_used_at
    return seen is not None, seen or row.enrolled_at, str(row.id)


def after_cursor(rows: list[DeviceRow], cursor: str | None) -> list[DeviceRow]:
    if cursor is None:
        return rows
    ids = [str(row.id) for row in rows]
    if cursor not in ids:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])
    return rows[ids.index(cursor) + 1 :]


async def list_devices(context: WorkspaceContext, limit: int, cursor: str | None) -> DevicePage:
    now = datetime.now(UTC)
    async with context.transaction() as session:
        rows = sorted(await repository.live_devices(session), key=contact_order)
        names = await repository.member_names(session)
    may_manage = Capability.DEVICES_MANAGE in context.capabilities
    page = after_cursor(rows, cursor)
    shown = page[:limit]
    return DevicePage(
        data=[device_view(row, names, now, may_manage) for row in shown],
        next_cursor=str(shown[-1].id) if len(page) > limit else None,
        total=len(rows),
        silent_count=sum(1 for row in rows if silent_days(row, now) is not None),
        allowed_actions=["issue_code"] if may_manage else [],
        withheld_actions=[] if may_manage else [withheld("issue_code")],
    )


def owner_refused(error: DBAPIError) -> ProblemError:
    cause = database_cause(error)
    if cause is None or cause.diag.message_primary != "device-code-owner":
        raise error
    detail = "Choose a field engineer of this workspace."
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/owner_id", detail=detail)])


async def issue_code(context: WorkspaceContext, asked: RequestKey, body: DeviceCodeCreate) -> JSONResponse:
    code = new_code()
    plain = normalised(code)
    expires = datetime.now(UTC).replace(microsecond=0) + CODE_LIFE
    async with context.transaction() as session:
        stored = await keys.claim(session, asked.key, asked.request_hash)
        if stored is not None:
            return replay(stored, asked)
        try:
            await repository.issue(session, uuid7(), body.owner_id, code_hash(plain or ""), expires)
        except DBAPIError as error:
            raise owner_refused(error) from error
        names = await repository.member_names(session)
        owner = PersonRef(id=body.owner_id, name=names.get(body.owner_id) or FORMER_MEMBER)
        kept = DeviceCodeIssued(code=None, owner=owner, expires_at=expires)
        await keys.store(session, asked.key, (201, {}, kept.model_dump(mode="json")))
    shown = DeviceCodeIssued(code=code, owner=owner, expires_at=expires)
    return JSONResponse(shown.model_dump(mode="json"), status_code=201, headers=NO_STORE)


async def revoke_device(context: WorkspaceContext, device_id: UUID) -> None:
    async with context.transaction() as session:
        if not await repository.revoke(session, device_id, "admin"):
            raise ProblemError(NOT_FOUND)


# J16's device rules: the page with silent phones first, a code shown once and replayed without it, revoke.
