from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

ISSUE = text("SELECT field.issue_enrolment_code(:id, :owner, :hash, :expires)")
LIVE = text(
    "SELECT id, model, os_version, app_version, user_id, enrolled_at, last_used_at "
    "FROM field.device WHERE revoked_at IS NULL"
)
MODEL = text("SELECT model FROM field.device WHERE id = :id")
NAMES = text("SELECT user_id, display_name FROM core.member_names()")
WORKSPACE = text("SELECT name FROM core.workspace WHERE id = core.current_workspace()")
REVOKE = text("SELECT field.revoke_device(:id, :reason)")
FIND_CODE = text("SELECT workspace_id, code_id, user_id FROM field.enrolment_code_lookup(:hash)")
ENROL = text(
    "SELECT device_id, workspace_name, user_name "
    "FROM field.enrol_device(:id, :code, :token, :model, :os, :app, :platform)"
)


@dataclass(frozen=True)
class DeviceRow:
    id: UUID
    model: str
    os_version: str
    app_version: str
    user_id: UUID
    enrolled_at: datetime
    last_used_at: datetime | None


@dataclass(frozen=True)
class CodeRow:
    workspace_id: UUID
    code_id: UUID
    user_id: UUID


@dataclass(frozen=True)
class Enrolled:
    device_id: UUID
    workspace_name: str
    user_name: str


async def issue(session: AsyncSession, code_id: UUID, owner: UUID, hashed: bytes, expires: datetime) -> None:
    await session.execute(ISSUE, {"id": code_id, "owner": owner, "hash": hashed, "expires": expires})


async def live_devices(session: AsyncSession) -> list[DeviceRow]:
    return [DeviceRow(*row) for row in await session.execute(LIVE)]


async def device_model(session: AsyncSession, device_id: UUID) -> str | None:
    found = await session.scalar(MODEL, {"id": device_id})
    return None if found is None else str(found)


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return {row[0]: str(row[1]) for row in await session.execute(NAMES)}


async def workspace_name(session: AsyncSession) -> str | None:
    found = await session.scalar(WORKSPACE)
    return None if found is None else str(found)


async def revoke(session: AsyncSession, device_id: UUID, reason: str) -> bool:
    return bool(await session.scalar(REVOKE, {"id": device_id, "reason": reason}))


async def find_code(session: AsyncSession, hashed: bytes) -> CodeRow | None:
    row = (await session.execute(FIND_CODE, {"hash": hashed})).first()
    return None if row is None else CodeRow(*row)


async def enrol(session: AsyncSession, values: dict[str, object]) -> Enrolled:
    row = (await session.execute(ENROL, values)).one()
    return Enrolled(row[0], str(row[1]), str(row[2]))


# Device data through text() and the field definers: codes, live devices, names, revoke and enrol.
