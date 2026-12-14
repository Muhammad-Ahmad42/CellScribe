import time
from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, deactivate, person, workspace_flag
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.tokens import claims, mint, rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def bearer(subject: str, email: str, **changes: object) -> dict[str, str]:
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email, **changes))}"}


def member(database: Database, role: str) -> tuple[UUID, UUID, dict[str, str]]:
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        workspace = seed.workspace(admin, organisation)
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, role)
    return organisation, workspace, bearer(subject, email)


def test_a_non_member_gets_not_found(client: TestClient, database: Database) -> None:
    _, _, headers = member(database, "viewer")
    _, elsewhere, _ = member(database, "viewer")
    response = client.get(f"/v1/workspaces/{elsewhere}/audit-probe", headers=headers)
    assert (response.status_code, response.json()["type"]) == (404, "/problems/not-found")
    assert client.get(f"/v1/workspaces/{uuid7()}/audit-probe", headers=headers).status_code == 404


def test_a_member_with_the_capability_works_in_its_workspace(client: TestClient, database: Database) -> None:
    _, workspace, headers = member(database, "viewer")
    response = client.get(f"/v1/workspaces/{workspace}/audit-probe", headers=headers)
    assert (response.status_code, response.json()) == (200, str(workspace))


def test_a_member_without_the_capability_gets_403_with_roles(client: TestClient, database: Database) -> None:
    _, workspace, headers = member(database, "viewer")
    body = client.get(f"/v1/workspaces/{workspace}/settings-probe", headers=headers).json()
    assert (body["status"], body["type"]) == (403, "/problems/forbidden")
    assert body["required_roles"] == ["Workspace admin"]


def test_a_deactivated_person_gets_not_found(client: TestClient, database: Database) -> None:
    organisation, workspace, headers = member(database, "workspace_admin")
    assert client.get(f"/v1/workspaces/{workspace}/settings-probe", headers=headers).status_code == 200
    with database.admin() as admin:
        user = admin.execute(
            "SELECT user_id FROM core.membership WHERE workspace_id = %s", (workspace,)
        ).fetchone()
        assert user is not None
        deactivate(admin, organisation, UUID(str(user[0])))
    assert client.get(f"/v1/workspaces/{workspace}/settings-probe", headers=headers).status_code == 404


def test_a_deactivated_organisation_admin_holds_no_admin_capability(
    client: TestClient, database: Database
) -> None:
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        user, subject, email = person(admin)
        seed.org_admin(admin, organisation, user)
    headers = bearer(subject, email)
    assert client.get(f"/v1/organisations/{organisation}/probe", headers=headers).status_code == 200
    with database.admin() as admin:
        deactivate(admin, organisation, user)
    assert client.get(f"/v1/organisations/{organisation}/probe", headers=headers).status_code == 404


def test_a_release_that_is_off_is_not_found(client: TestClient, database: Database) -> None:
    _, workspace, headers = member(database, "engineer")
    assert client.get(f"/v1/workspaces/{workspace}/energy-advice", headers=headers).status_code == 404
    with database.admin() as admin:
        workspace_flag(admin, workspace, "energy_advisor", enabled=True)
    assert client.get(f"/v1/workspaces/{workspace}/energy-advice", headers=headers).status_code == 200


def test_a_v1_release_is_on_until_the_workspace_turns_it_off(client: TestClient, database: Database) -> None:
    _, workspace, headers = member(database, "engineer")
    assert client.get(f"/v1/workspaces/{workspace}/alarms", headers=headers).status_code == 200
    with database.admin() as admin:
        workspace_flag(admin, workspace, "alarms", enabled=False)
    assert client.get(f"/v1/workspaces/{workspace}/alarms", headers=headers).status_code == 404


def test_a_support_grant_needs_a_check_from_the_last_five_minutes(
    client: TestClient, database: Database
) -> None:
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        workspace = seed.workspace(admin, organisation)
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, "workspace_admin")
    old = bearer(subject, email, auth_time=int(time.time()) - 360)
    response = client.post(f"/v1/workspaces/{workspace}/support-probe", headers=old)
    body = response.json()
    assert (response.status_code, body["type"], body["max_age_minutes"]) == (403, "/problems/mfa-required", 5)
    fresh = bearer(subject, email, auth_time=int(time.time()) - 30)
    assert client.post(f"/v1/workspaces/{workspace}/support-probe", headers=fresh).status_code == 200


def test_the_first_sign_in_creates_the_user_once(client: TestClient, database: Database) -> None:
    subject = f"new-{uuid7()}"
    headers = bearer(subject, f"{subject}@example.com")
    for _ in range(2):
        assert client.get(f"/v1/workspaces/{uuid7()}/audit-probe", headers=headers).status_code == 404
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT count(*) FROM core.app_user WHERE idp_subject = %s", (subject,)
        ).fetchone()
    assert rows == (1,)


def test_a_bad_token_never_reaches_the_database(client: TestClient, database: Database) -> None:
    _, workspace, _ = member(database, "viewer")
    response = client.get(
        f"/v1/workspaces/{workspace}/audit-probe", headers={"Authorization": "Bearer x.y.z"}
    )
    assert (response.status_code, response.headers["www-authenticate"]) == (401, "Bearer")


# The request lifecycle against a real database: 404 for outsiders, 403 with roles, releases and fresh checks.
