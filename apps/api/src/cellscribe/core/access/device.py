import hashlib
import re
from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header, Request
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.checks import check_capability, check_release, flag_is_on
from cellscribe.core.access.field_app import FieldApp, check_app_version, field_app_or_404
from cellscribe.core.access.membership import CURRENT_MEMBERSHIP, MembershipRead, read_flags
from cellscribe.core.access.origin import origin_address
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import workspace_capabilities
from cellscribe.core.authz.roles import Role
from cellscribe.core.identity.bearer import CHALLENGE, unauthenticated
from cellscribe.core.problems import NOT_FOUND, RATE_LIMITED, ProblemError, ProblemType
from cellscribe.core.rate_limits import Rule, take
from cellscribe.core.releases import FLAGS, FlagName
from cellscribe.core.tenancy import open_transaction

DEVICE_BEARER = re.compile(r"^Bearer ([A-Za-z0-9_-]{43})$", re.IGNORECASE)
DEVICE_REVOKED = ProblemType("/problems/device-revoked", "This phone was removed", 401)
DEVICE_EXPIRED = ProblemType("/problems/device-expired", "Sign in again", 401)
DEVICE_CALLS = Rule("device_call", 300, 60)
LOOKUP = text("SELECT workspace_id, user_id, device_id, state FROM field.device_lookup(:hash)")
VERSION_HEADER = Header(alias="X-App-Version", max_length=32, description="The field app's version.")


def token_hash(token: str) -> bytes:
    return hashlib.sha256(token.encode("ascii")).digest()


@dataclass(frozen=True)
class DeviceCaller:
    device_id: UUID
    workspace_id: UUID
    user_id: UUID
    sessions: async_sessionmaker[AsyncSession]

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.sessions, workspace_id=self.workspace_id, user_id=self.user_id)


@dataclass(frozen=True)
class DeviceMember:
    caller: DeviceCaller
    app: FieldApp
    role: Role
    capabilities: frozenset[Capability]
    flags: frozenset[FlagName]


async def membership_in(session: AsyncSession, workspace_id: UUID) -> MembershipRead | None:
    row = (await session.execute(CURRENT_MEMBERSHIP, {"workspace": workspace_id})).first()
    if row is None:
        return None
    return MembershipRead(Role(row[0]), row[1], await read_flags(session, workspace_id, row[1]))


async def device_caller(
    request: Request, authorization: Annotated[str | None, Header(include_in_schema=False)] = None
) -> DeviceCaller:
    field_app_or_404()
    found = DEVICE_BEARER.match(authorization or "")
    if found is None:
        raise unauthenticated()
    sessions = runtime_of(request).sessions
    async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
        verdict = await take(session, DEVICE_CALLS, origin_address(request))
        row = (
            (await session.execute(LOOKUP, {"hash": token_hash(found.group(1))})).first()
            if verdict.allowed
            else None
        )
    if not verdict.allowed:
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(verdict.retry_after)})
    if row is None:
        raise unauthenticated()
    if row.state != "active":
        raise ProblemError(DEVICE_REVOKED if row.state == "revoked" else DEVICE_EXPIRED, headers=CHALLENGE)
    return DeviceCaller(row.device_id, row.workspace_id, row.user_id, sessions)


async def device_member(
    caller: Annotated[DeviceCaller, Depends(device_caller)],
    app_version: Annotated[str, VERSION_HEADER],
) -> DeviceMember:
    app = field_app_or_404()
    check_app_version(app, app_version)
    async with open_transaction(caller.sessions, workspace_id=None, user_id=caller.user_id) as session:
        found = await membership_in(session, caller.workspace_id)
    if found is None:
        raise ProblemError(NOT_FOUND)
    check_release(FlagName.FIELD, found.overrides)
    held = workspace_capabilities(found.role)
    check_capability(Capability.DEVICES_ENROLL, held)
    on = frozenset(
        name for name in FlagName if FLAGS[name].scope == "workspace" and flag_is_on(name, found.overrides)
    )
    return DeviceMember(caller, app, found.role, held, on)


# The device token check beside the user token: rate, lookup by hash, revoked, expired, then version and role.
