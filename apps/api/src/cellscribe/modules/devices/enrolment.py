from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.checks import check_release
from cellscribe.core.access.device import membership_in, token_hash
from cellscribe.core.access.field_app import FieldApp
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text, workspace_capabilities
from cellscribe.core.database_errors import database_cause
from cellscribe.core.idempotency.service import Answer
from cellscribe.core.identity.bearer import unauthenticated
from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import (
    RATE_LIMITED,
    VALIDATION,
    FieldError,
    ProblemError,
    ProblemExtras,
    ProblemType,
)
from cellscribe.core.rate_limits import Rule, take
from cellscribe.core.releases import FlagName
from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.devices import repository
from cellscribe.modules.devices.codes import code_hash, normalised
from cellscribe.modules.devices.schemas import DeviceEnrolled, DeviceEnrolment, PersonRef, WorkspaceRef

PER_PERSON = Rule("device_enrol_person", 5, 900)
PER_ADDRESS = Rule("device_enrol_address", 10, 900)
FRESH_SIGN_IN = timedelta(minutes=10)
SIGN_IN_TOO_OLD = ProblemType("/problems/sign-in-too-old", "Sign in again", 401)
CODE_INVALID = ProblemType("/problems/device-code-invalid", "Code not accepted", 422)
OTHER_PERSON = ProblemType("/problems/device-code-other-person", "Code for someone else", 422)
ENROL_NOT_ALLOWED = ProblemType("/problems/enrol-not-allowed", "Not allowed", 403)


def code_invalid() -> ProblemError:
    detail = "That code didn't work. Check it, or ask your admin for a new one."
    return ProblemError(CODE_INVALID, detail, [FieldError(pointer="/code", detail="That code didn't work.")])


def not_allowed() -> ProblemError:
    roles = required_roles_text(Capability.DEVICES_ENROLL)
    detail = f"Enrolling a phone needs the {' or '.join(roles)} role."
    return ProblemError(ENROL_NOT_ALLOWED, detail, extras=ProblemExtras(required_roles=roles))


def check_sign_in(claims: IdentityClaims, app: FieldApp, now: datetime) -> None:
    if claims.client != app.client_id:
        raise unauthenticated()
    if claims.auth_time is None or now - claims.auth_time > FRESH_SIGN_IN:
        raise ProblemError(SIGN_IN_TOO_OLD, "Sign in again to enrol this phone.")


async def count_try(sessions: async_sessionmaker[AsyncSession], user_id: UUID, address: str) -> None:
    async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
        person = await take(session, PER_PERSON, str(user_id))
        origin = await take(session, PER_ADDRESS, address)
    refused = [each for each in (person, origin) if not each.allowed]
    if refused:
        wait = max(each.retry_after for each in refused)
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(wait)})


async def check_member(session: AsyncSession, workspace_id: UUID) -> None:
    found = await membership_in(session, workspace_id)
    if found is None:
        raise not_allowed()
    check_release(FlagName.FIELD, found.overrides)
    if Capability.DEVICES_ENROLL not in workspace_capabilities(found.role):
        raise not_allowed()


def refusal(error: DBAPIError) -> ProblemError:
    cause = database_cause(error)
    message = cause.diag.message_primary if cause is not None else None
    if message == "device-code-invalid":
        return code_invalid()
    if message == "device-token-taken":
        field = FieldError(pointer="/device_token", detail="Make a new token for this phone.")
        return ProblemError(VALIDATION, errors=[field])
    raise error


async def enrol(session: AsyncSession, user_id: UUID, body: DeviceEnrolment) -> Answer:
    plain = normalised(body.code)
    found = None if plain is None else await repository.find_code(session, code_hash(plain))
    if found is None:
        raise code_invalid()
    if found.user_id != user_id:
        raise ProblemError(
            OTHER_PERSON,
            "This code is for someone else.",
            [FieldError(pointer="/code", detail="This code is for someone else.")],
        )
    await check_member(session, found.workspace_id)
    values: dict[str, object] = {
        "id": uuid7(),
        "code": found.code_id,
        "token": token_hash(body.device_token),
        "model": body.model,
        "os": body.os_version,
        "app": body.app_version,
        "platform": body.platform,
    }
    try:
        done = await repository.enrol(session, values)
    except DBAPIError as error:
        raise refusal(error) from error
    return Answer(
        201,
        DeviceEnrolled(
            device_id=done.device_id,
            workspace=WorkspaceRef(id=found.workspace_id, name=done.workspace_name),
            user=PersonRef(id=user_id, name=done.user_name),
        ),
    )


# K1's enrolment: a fresh field sign-in, tries counted first, the code by hash, the role, then the definer.
