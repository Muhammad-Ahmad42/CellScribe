from collections.abc import Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI
from pydantic import SecretStr
from sqlalchemy import text

from cellscribe.core.access.organisation import OrganisationContext, require_organisation
from cellscribe.core.access.runtime import AccessRuntime, build_runtime
from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.config import Settings
from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.db.settings import DatabaseSettings
from cellscribe.core.ids import uuid7
from cellscribe.core.releases import FlagName
from cellscribe.core.tenancy import current_workspace
from cellscribe.main import create_app
from cellscribe.tests.integration.harness import DATABASE, Admin, Database
from cellscribe.tests.tokens import ISSUER, SETTINGS, KeyServer, SigningKey

routes = APIRouter(prefix="/v1")


@routes.get("/workspaces/{ws}/audit-probe")
async def read_audit(context: Annotated[WorkspaceContext, Depends(require(Capability.AUDIT_READ))]) -> str:
    async with context.transaction() as session:
        return str(await current_workspace(session))


@routes.get("/workspaces/{ws}/settings-probe")
async def change_settings(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SETTINGS_MANAGE))],
) -> str:
    return context.role.value


@routes.get("/workspaces/{ws}/alarms")
async def alarms(
    context: Annotated[WorkspaceContext, Depends(require(Capability.ISSUES_READ, release=FlagName.ALARMS))],
) -> str:
    return "on"


@routes.get("/workspaces/{ws}/energy-advice")
async def energy_advice(
    context: Annotated[
        WorkspaceContext, Depends(require(Capability.ISSUES_READ, release=FlagName.ENERGY_ADVISOR))
    ],
) -> str:
    return "on"


@routes.post("/workspaces/{ws}/support-probe")
async def grant_support(
    context: Annotated[
        WorkspaceContext, Depends(require(Capability.SUPPORT_GRANTS_MANAGE, fresh_check=True))
    ],
) -> str:
    return "granted"


@routes.get("/organisations/{organisationId}/probe")
async def memberships(
    context: Annotated[OrganisationContext, Depends(require_organisation(Capability.MEMBERS_MANAGE))],
) -> str:
    return "listed"


def login(database: Database, user: str = "cs_app") -> DatabaseSettings:
    return DatabaseSettings(
        host=database.host,
        port=database.port,
        name=DATABASE,
        user=user,
        password=SecretStr(database.passwords[user]),
    )


def loader_for(database: Database, key: SigningKey, user: str = "cs_app") -> Callable[[], AccessRuntime]:
    def load() -> AccessRuntime:
        engine = create_database_engine(login(database, user), pool_size=1, max_overflow=0)
        return build_runtime(SETTINGS, engine, KeyServer([key]).transport())

    return load


def access_app(database: Database, key: SigningKey, user: str = "cs_app") -> FastAPI:
    app = create_app(Settings(environment="test", trusted_forwarders=()), loader_for(database, key, user))
    app.include_router(routes)
    return app


def person(admin: Admin) -> tuple[UUID, str, str]:
    found = uuid7()
    subject, email = f"subject-{found}", f"{found}@example.com"
    admin.execute(
        "INSERT INTO core.app_user (id, issuer, idp_subject, email, email_verified, display_name) "
        "VALUES (%s, %s, %s, %s, true, 'Person')",
        (found, ISSUER, subject, email),
    )
    return found, subject, email


def deactivate(admin: Admin, organisation_id: UUID, user_id: UUID) -> None:
    admin.execute(
        "INSERT INTO core.deactivation (organisation_id, user_id) VALUES (%s, %s)", (organisation_id, user_id)
    )


def workspace_flag(admin: Admin, workspace_id: UUID, name: str, enabled: bool) -> None:
    admin.execute(
        "INSERT INTO core.feature_flag (id, scope, workspace_id, name, enabled) "
        "VALUES (%s, 'workspace', %s, %s, %s)",
        (uuid7(), workspace_id, name, enabled),
    )


SESSION_SET = text("SELECT set_config('app.user_id', :user, false)")


# A throwaway app for the access tests: routes that declare each check, a cs_app runtime and seed helpers.
