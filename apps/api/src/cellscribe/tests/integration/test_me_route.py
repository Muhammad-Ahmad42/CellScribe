from collections.abc import Iterator
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, deactivate, person, workspace_flag
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.tokens import claims, mint, rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key("me-1")


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def signed_in(database: Database) -> tuple[UUID, dict[str, str]]:
    with database.admin() as admin:
        user, subject, email = person(admin)
    token = mint(KEY, claims(sub=subject, email=email))
    return user, {"Authorization": f"Bearer {token}"}


def test_me_lists_current_memberships_with_capabilities_and_flags(
    client: TestClient, database: Database
) -> None:
    user, headers = signed_in(database)
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        kept, ended = seed.workspace(admin, organisation), seed.workspace(admin, organisation)
        seed.member(admin, kept, user, "manager")
        seed.member(admin, ended, user, "viewer")
        admin.execute("UPDATE core.membership SET ended_at = now() WHERE workspace_id = %s", (ended,))
        workspace_flag(admin, kept, "energy_advisor", enabled=True)
    response = client.get("/v1/me", headers=headers)
    body = response.json()
    assert response.status_code == 200
    assert body["user"]["id"] == str(user)
    assert [(o["id"], o["is_admin"], o["capabilities"]) for o in body["organisations"]] == [
        (str(organisation), False, ["roles.read"])
    ]
    [workspace] = body["workspaces"]
    assert (workspace["id"], workspace["role"], workspace["start_route"]) == (
        str(kept),
        "Manager",
        f"/w/{kept}",
    )
    assert "notes.approve" in workspace["capabilities"]
    flags = workspace["flags"]
    assert (flags["energy_advisor"], flags["alarms"], flags["changes"], flags["anomaly_detection"]) == (
        True,
        True,
        True,
        False,
    )


def test_an_organisation_admin_without_membership_sees_no_workspace(
    client: TestClient, database: Database
) -> None:
    user, headers = signed_in(database)
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        seed.workspace(admin, organisation)
        seed.org_admin(admin, organisation, user)
    body = client.get("/v1/me", headers=headers).json()
    assert body["workspaces"] == []
    assert body["organisations"][0]["is_admin"] is True
    assert "workspaces.manage" in body["organisations"][0]["capabilities"]


def test_a_person_with_nothing_gets_empty_lists(client: TestClient, database: Database) -> None:
    _, headers = signed_in(database)
    body = client.get("/v1/me", headers=headers).json()
    assert (body["organisations"], body["workspaces"]) == ([], [])


def test_a_deactivated_person_sees_neither_organisation_nor_workspace(
    client: TestClient, database: Database
) -> None:
    user, headers = signed_in(database)
    with database.admin() as admin:
        organisation = seed.organisation(admin)
        seed.member(admin, seed.workspace(admin, organisation), user, "engineer")
        deactivate(admin, organisation, user)
    body = client.get("/v1/me", headers=headers).json()
    assert (body["organisations"], body["workspaces"]) == ([], [])


def test_me_needs_a_valid_token(client: TestClient) -> None:
    assert client.get("/v1/me").status_code == 401
    bad = client.get("/v1/me", headers={"Authorization": "Bearer a.b.c"})
    assert (bad.status_code, bad.json()["type"]) == (401, "/problems/unauthenticated")


@pytest.mark.parametrize(("provider", "stored"), [(None, True), ("tenant-entra", False)])
def test_the_stored_email_verified_follows_the_trust_rule(
    client: TestClient, database: Database, provider: str | None, stored: bool
) -> None:
    subject = f"subject-{uuid4()}"
    token = mint(KEY, claims(sub=subject, email=f"{subject}@example.com", identity_provider=provider))
    assert client.get("/v1/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    with database.admin() as admin:
        found = admin.execute("SELECT email_verified FROM core.app_user WHERE idp_subject = %s", (subject,))
        assert found.fetchone() == (stored,)


# GET /v1/me against a real database: memberships only, organisation admins, deactivation and the token.
