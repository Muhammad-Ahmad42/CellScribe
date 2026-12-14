import secrets
import time
from collections.abc import Callable, Iterator
from typing import Annotated
from uuid import UUID

import httpx2
import pytest
from cryptography.fernet import Fernet
from fastapi import APIRouter, Depends
from fastapi.testclient import TestClient

from cellscribe.core.access.api_key import ApiKeyCaller, require_scope
from cellscribe.core.access.runtime import AccessRuntime, build_runtime
from cellscribe.core.authz import registry
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.config import Settings
from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.ids import uuid7
from cellscribe.core.releases import Release, is_in_release
from cellscribe.core.tenancy import current_workspace
from cellscribe.main import create_app
from cellscribe.modules.admin.platform import outbound
from cellscribe.modules.admin.platform import router as platform_router
from cellscribe.modules.commercial import router as commercial_router
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import login, person
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.tokens import ISSUER, SETTINGS, KeyServer, claims, mint, rsa_key

KEY = rsa_key("platform-1")
ISSUER_ENV = {"CELLSCRIBE_OIDC_ISSUER": ISSUER}
PUBLIC = ["93.184.216.34"]
probe = APIRouter(prefix="/v1")


@probe.get("/key-probe")
async def key_probe(caller: Annotated[ApiKeyCaller, Depends(require_scope("issues:read"))]) -> str:
    async with caller.transaction() as session:
        return str(await current_workspace(session))


@probe.get("/key-probe-other")
async def key_probe_other(caller: Annotated[ApiKeyCaller, Depends(require_scope("mcp:read"))]) -> str:
    return "other"


def v1_released(capability: Capability, _tier: object = None) -> bool:
    return is_in_release(GRANTS[capability].release, Release.V1)


def loader(database: Database) -> Callable[[], AccessRuntime]:
    def load() -> AccessRuntime:
        engine = create_database_engine(login(database), pool_size=3, max_overflow=0)
        return build_runtime(SETTINGS, engine, KeyServer([KEY]).transport())

    return load


def answering(handler: Callable[[httpx2.Request], httpx2.Response]) -> Callable[[], httpx2.AsyncClient]:
    def make() -> httpx2.AsyncClient:
        return httpx2.AsyncClient(transport=httpx2.MockTransport(handler), follow_redirects=False)

    return make


async def public_resolve(host: str) -> list[str]:
    return ["10.0.0.5"] if host.startswith("internal") else PUBLIC


def client_for(database: Database, patch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    patch.setattr(registry, "is_released", v1_released)
    patch.setattr(outbound, "resolve", public_resolve)
    patch.setenv("CELLSCRIBE_SECRETS_KEY", Fernet.generate_key().decode())
    for name, value in ISSUER_ENV.items():
        patch.setenv(name, value)
    app = create_app(Settings(environment="test", trusted_forwarders=()), loader(database))
    for found in (platform_router.router, commercial_router.router, probe):
        app.include_router(found)
    with TestClient(app, raise_server_exceptions=False) as running:
        yield running


def headers_of(subject: str, email: str, **changes: object) -> dict[str, str]:
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email, **changes))}"}


def keyed(headers: dict[str, str]) -> dict[str, str]:
    return {**headers, "Idempotency-Key": secrets.token_hex(8)}


def stale(headers_for: tuple[str, str]) -> dict[str, str]:
    return headers_of(*headers_for, auth_time=int(time.time()) - 3600)


def flag(
    admin: Admin,
    name: str,
    *,
    workspace: UUID | None = None,
    organisation: UUID | None = None,
    enabled: bool = True,
) -> None:
    admin.execute(
        "INSERT INTO core.feature_flag (id, scope, organisation_id, workspace_id, name, enabled) "
        "VALUES (%s, %s, %s, %s, %s, %s)",
        (uuid7(), "workspace" if workspace else "organisation", organisation, workspace, name, enabled),
    )


class Who:
    def __init__(self, database: Database) -> None:
        with database.admin() as admin:
            self.id, self.subject, self.email = person(admin)

    def headers(self, **changes: object) -> dict[str, str]:
        return headers_of(self.subject, self.email, **changes)

    def old_check(self) -> dict[str, str]:
        return stale((self.subject, self.email))


def workspace_with(database: Database, role: str = "workspace_admin") -> tuple[UUID, Who]:
    who = Who(database)
    with database.admin() as admin:
        org = seed.organisation(admin)
        space = seed.workspace(admin, org)
        seed.member(admin, space, who.id, role)
        flag(admin, "integrations", workspace=space)
    return space, who


def member_of(database: Database, space: UUID, role: str) -> Who:
    who = Who(database)
    with database.admin() as admin:
        seed.member(admin, space, who.id, role)
    return who


def organisation_with(
    database: Database, flags: tuple[str, ...], off: tuple[str, ...] = ()
) -> tuple[UUID, list[UUID], Who]:
    boss = Who(database)
    with database.admin() as admin:
        org = seed.organisation(admin)
        spaces = [seed.workspace(admin, org), seed.workspace(admin, org)]
        seed.org_admin(admin, org, boss.id)
        seed.member(admin, spaces[0], boss.id, "workspace_admin")
        for name in flags:
            flag(admin, name, organisation=org)
        for name in off:
            flag(admin, name, organisation=org, enabled=False)
    return org, spaces, boss


# Shared helpers for the platform and commercial tests: the app with its routes, people, flags and answers.
