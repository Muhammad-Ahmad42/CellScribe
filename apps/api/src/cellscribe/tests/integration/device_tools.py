import secrets
import time
from collections.abc import Callable
from uuid import UUID

from fastapi.testclient import TestClient
from httpx2 import Response

from cellscribe.core.access.field_app import CLIENT_VARIABLE, MIN_VERSION_VARIABLE, SERVER_NAME_VARIABLE
from cellscribe.core.access.runtime import AccessRuntime, build_runtime
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.ids import uuid7
from cellscribe.core.releases import Release, is_in_release
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import login, person, workspace_flag
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.sources_tools import KEY, headers_for
from cellscribe.tests.tokens import SETTINGS, KeyServer, claims, mint

FIELD_CLIENT = "cellscribe-field"
FIELD_ENV = {SERVER_NAME_VARIABLE: "CellScribe", CLIENT_VARIABLE: FIELD_CLIENT, MIN_VERSION_VARIABLE: "1.0.0"}
PHONE = {"model": "Pixel 8", "os_version": "Android 14", "app_version": "1.2.0", "platform": "android"}


def v1_released(capability: Capability, _tier: object = None) -> bool:
    return is_in_release(GRANTS[capability].release, Release.V1)


def loader(database: Database) -> Callable[[], AccessRuntime]:
    def load() -> AccessRuntime:
        engine = create_database_engine(login(database), pool_size=3, max_overflow=0)
        return build_runtime(SETTINGS, engine, KeyServer([KEY]).transport())

    return load


def field_space(database: Database) -> tuple[UUID, dict[str, str]]:
    workspace = new_workspace(database)
    with database.admin() as admin:
        workspace_flag(admin, workspace, "field", True)
        admin.execute("DELETE FROM core.rate_limit WHERE bucket LIKE 'device_enrol_address:%'")
    admin_headers, _ = headers_for(database, workspace, "workspace_admin")
    return workspace, admin_headers


def field_person(database: Database, workspace: UUID, signed_in_ago: int = 60) -> tuple[UUID, dict[str, str]]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, "field_engineer")
    fresh = claims(sub=subject, email=email, azp=FIELD_CLIENT, auth_time=int(time.time()) - signed_in_ago)
    return user, {"Authorization": f"Bearer {mint(KEY, fresh)}"}


def issue(
    client: TestClient, workspace: UUID, headers: dict[str, str], owner: UUID, key: str = ""
) -> Response:
    sent = {**headers, "Idempotency-Key": key or uuid7().hex}
    return client.post(
        f"/v1/workspaces/{workspace}/device-codes", headers=sent, json={"owner_id": str(owner)}
    )


def enrol(client: TestClient, headers: dict[str, str], code: str, token: str = "") -> Response:
    sent = {**headers, "Idempotency-Key": uuid7().hex, "X-App-Version": "1.2.0"}
    body = {"code": code, "device_token": token or new_token(), **PHONE}
    return client.post("/v1/devices", headers=sent, json=body)


def new_token() -> str:
    return secrets.token_urlsafe(32)


def device_headers(token: str, version: str = "1.2.0") -> dict[str, str]:
    return {"Authorization": f"Bearer {token}", "X-App-Version": version}


def enrolled_phone(client: TestClient, database: Database) -> tuple[UUID, dict[str, str], str, str]:
    workspace, admin_headers = field_space(database)
    owner, field_headers = field_person(database, workspace)
    code = issue(client, workspace, admin_headers, owner).json()["code"]
    token = new_token()
    made = enrol(client, field_headers, code, token)
    assert made.status_code == 201, made.text
    return workspace, admin_headers, token, made.json()["device_id"]


# Helpers for the device tests: the V1 tier, a field workspace, a field engineer, codes, enrolment, tokens.
