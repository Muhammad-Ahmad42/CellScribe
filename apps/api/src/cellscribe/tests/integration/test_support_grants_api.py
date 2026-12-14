from collections.abc import Callable, Iterator
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from typing import Annotated
from uuid import UUID

import pytest
from fastapi import APIRouter, Depends, FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response

from cellscribe.core.access.runtime import AccessRuntime, build_runtime
from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.config import Settings
from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.ids import uuid7
from cellscribe.main import create_app
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import login, person
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.sources_tools import KEY, headers_for
from cellscribe.tests.tokens import SETTINGS, KeyServer, claims, mint

pytestmark = pytest.mark.integration
probes = APIRouter(prefix="/v1/workspaces/{ws}")


@probes.get("/probe-jobs")
async def probe_jobs(context: Annotated[WorkspaceContext, Depends(require(Capability.JOBS_READ))]) -> str:
    return "seen"


@probes.post("/probe-jobs")
async def probe_write(context: Annotated[WorkspaceContext, Depends(require(Capability.JOBS_READ))]) -> str:
    return "written"


@probes.get("/probe-audit")
async def probe_audit(context: Annotated[WorkspaceContext, Depends(require(Capability.AUDIT_READ))]) -> str:
    return "audit"


def loader(database: Database) -> Callable[[], AccessRuntime]:
    def load() -> AccessRuntime:
        engine = create_database_engine(login(database), pool_size=2, max_overflow=0)
        built = build_runtime(SETTINGS, engine, KeyServer([KEY]).transport())
        support = create_database_engine(login(database, "cs_support"), pool_size=2, max_overflow=0)
        return replace(built, support_engine=support)

    return load


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    app: FastAPI = create_app(Settings(environment="test", trusted_forwarders=()), loader(database))
    app.include_router(probes)
    with TestClient(app, raise_server_exceptions=False) as found:
        yield found


def support_person(database: Database, **token: object) -> tuple[UUID, dict[str, str]]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.mark_support(admin, user)
    return user, {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email, **token))}"}


def post(
    client: TestClient, url: str, headers: dict[str, str], body: dict[str, object] | None, **more: str
) -> Response:
    return client.post(url, headers={**headers, "Idempotency-Key": uuid7().hex, **more}, json=body)


def test_an_admin_grants_extends_and_ends_and_support_reads_only_while_it_lasts(
    client: TestClient, database: Database
) -> None:
    workspace = new_workspace(database)
    admin_headers, _ = headers_for(database, workspace, "workspace_admin")
    helper, helper_headers = support_person(database)
    base = f"/v1/workspaces/{workspace}"
    assert client.get(f"{base}/probe-jobs", headers=helper_headers).status_code == 404
    staff = client.get(f"{base}/support-staff", headers=admin_headers).json()
    assert str(helper) in [each["id"] for each in staff["people"]]
    body = {"grantee_id": str(helper), "reason": "Check the missing cell-days", "duration_hours": 24}
    made = post(client, f"{base}/support-grants", admin_headers, body)
    assert (made.status_code, made.json()["state"], made.headers["etag"]) == (201, "active", '"1"')
    grant = made.json()["id"]
    assert post(client, f"{base}/support-grants", admin_headers, body).status_code == 409
    assert client.get(f"{base}/probe-jobs", headers=helper_headers).text == '"seen"'
    assert client.post(f"{base}/probe-jobs", headers=helper_headers).status_code == 404
    assert client.get(f"{base}/probe-audit", headers=helper_headers).status_code == 404
    active = client.get(f"{base}/support-grants?state=active", headers=admin_headers).json()["data"]
    assert [(each["id"], each["last_used_at"] is not None) for each in active] == [(grant, True)]
    extended = post(
        client,
        f"{base}/support-grants/{grant}/extend",
        admin_headers,
        {"duration_hours": 72},
        **{"If-Match": '"1"'},
    )
    assert (extended.status_code, extended.headers["etag"]) == (200, '"2"')
    stale = post(client, f"{base}/support-grants/{grant}/end", admin_headers, None, **{"If-Match": '"1"'})
    assert stale.status_code == 412
    ended = post(client, f"{base}/support-grants/{grant}/end", admin_headers, None, **{"If-Match": '"2"'})
    assert (ended.status_code, ended.json()["state"]) == (200, "ended")
    assert client.get(f"{base}/probe-jobs", headers=helper_headers).status_code == 404
    past = client.get(f"{base}/support-grants?state=past", headers=admin_headers).json()["data"]
    assert [each["revoked_by"] is not None for each in past] == [True]


def grant_for(client: TestClient, database: Database, hours: int) -> tuple[str, dict[str, str], str]:
    workspace = new_workspace(database)
    admin_headers, _ = headers_for(database, workspace, "workspace_admin")
    helper, _ = support_person(database)
    base = f"/v1/workspaces/{workspace}/support-grants"
    body = {"grantee_id": str(helper), "reason": "Check the missing cell-days", "duration_hours": hours}
    return post(client, base, admin_headers, body).json()["id"], admin_headers, base


def extend(client: TestClient, base: str, headers: dict[str, str], grant: str, hours: int) -> Response:
    return post(client, f"{base}/{grant}/extend", headers, {"duration_hours": hours}, **{"If-Match": '"1"'})


def test_an_extension_counts_from_now_up_to_the_cap_and_never_shortens(
    client: TestClient, database: Database
) -> None:
    grant, headers, base = grant_for(client, database, 24)
    moved = extend(client, base, headers, grant, 168)
    ends = datetime.fromisoformat(moved.json()["ends_at"])
    assert moved.status_code == 200
    assert abs(ends - (datetime.now(UTC) + timedelta(hours=168))) < timedelta(minutes=2)
    again = post(client, f"{base}/{grant}/extend", headers, {"duration_hours": 24}, **{"If-Match": '"2"'})
    assert (again.status_code, again.json()["errors"][0]["pointer"]) == (422, "/duration_hours")
    assert "ends before the current end" in again.json()["errors"][0]["detail"]
    with database.admin() as admin:
        row = admin.execute("SELECT version FROM core.support_grant WHERE id = %s", (grant,)).fetchone()
    assert row == (2,)


def test_a_longer_extension_replaces_the_end_and_is_audited_with_it(
    client: TestClient, database: Database
) -> None:
    grant, headers, base = grant_for(client, database, 24)
    moved = extend(client, base, headers, grant, 72)
    ends = datetime.fromisoformat(moved.json()["ends_at"])
    assert abs(ends - (datetime.now(UTC) + timedelta(hours=72))) < timedelta(minutes=2)
    with database.admin() as admin:
        event = admin.execute(
            "SELECT detail ->> 'ends_at' FROM audit.event WHERE action = 'support.extended' AND target = %s",
            (f"support_grant:{grant}",),
        ).fetchone()
    assert event is not None
    assert datetime.fromisoformat(str(event[0])) == ends


def test_support_without_a_second_factor_is_refused_and_another_workspace_stays_closed(
    client: TestClient, database: Database
) -> None:
    mine, other = new_workspace(database), new_workspace(database)
    admin_headers, _ = headers_for(database, mine, "workspace_admin")
    helper, plain = support_person(database, acr="0", amr=["pwd"])
    body = {"grantee_id": str(helper), "reason": "Check the missing cell-days", "duration_hours": 24}
    assert post(client, f"/v1/workspaces/{mine}/support-grants", admin_headers, body).status_code == 201
    refused = client.get(f"/v1/workspaces/{mine}/probe-jobs", headers=plain)
    assert (refused.status_code, refused.json()["type"]) == (403, "/problems/mfa-required")
    assert client.get(f"/v1/workspaces/{other}/probe-jobs", headers=plain).status_code == 404


# The support routes and read path over a real database: grant, extend, end, one grant each, GET only.
