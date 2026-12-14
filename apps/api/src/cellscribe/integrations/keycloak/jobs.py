import logging
from uuid import UUID

from sqlalchemy import text

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.integrations.keycloak.client import KeycloakClient, LazyKeycloak

logger = logging.getLogger("cellscribe.keycloak")

IDENTITY_SYNC = "identity_sync"
KEYCLOAK_SERVICE = "keycloak"
TARGET = text("SELECT issuer, subject, should_be_on FROM core.identity_target(:user)")

AUDIT = text("SELECT core.audit_identity_sync(:user, :outcome, :enabled)")


class BadPayloadError(ValueError):
    pass


def keycloak_of(context: JobContext) -> KeycloakClient:
    found = context.service(KEYCLOAK_SERVICE)
    if isinstance(found, LazyKeycloak):
        return found.get()
    if isinstance(found, KeycloakClient):
        return found
    raise LookupError(KEYCLOAK_SERVICE)


def payload_user(context: JobContext) -> UUID:
    try:
        return UUID(str(context.payload.get("user_id")))
    except ValueError as error:
        raise BadPayloadError from error


async def record(context: JobContext, user: UUID, outcome: str, enabled: bool | None) -> None:
    async with context.transaction() as session:
        await session.execute(AUDIT, {"user": user, "outcome": outcome, "enabled": enabled})


async def identity_sync(context: JobContext) -> None:
    user = payload_user(context)
    async with context.transaction() as session:
        target = (await session.execute(TARGET, {"user": user})).first()
    if target is None:
        logger.warning("identity_sync: person %s is gone", user)
        await record(context, user, "person_gone", None)
        return
    wanted = bool(target.should_be_on)
    client = keycloak_of(context)
    if target.issuer != client.issuer:
        logger.warning("identity_sync not_managed: person %s belongs to another issuer", user)
        await record(context, user, "not_managed", wanted)
        return
    outcome = await client.set_enabled(str(target.subject), wanted)
    if outcome == "account_missing":
        logger.warning("identity_sync account_missing: person %s has no Keycloak account", user)
        await record(context, user, "account_missing", wanted)
        return
    await record(context, user, "applied", wanted)


KINDS = (JobKind(IDENTITY_SYNC, "platform", identity_sync, "Update a sign-in account", timeout_seconds=120),)


# The identity_sync kind: reads the wanted state at run time, then switches the account and its sessions.
