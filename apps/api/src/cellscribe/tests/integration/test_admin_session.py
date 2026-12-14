from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.admin_tools import actor, admin_client, keyed, organisation, set_token
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from admin_client(database, patch)


def test_me_carries_the_profile_version_and_a_rename_needs_it(client: TestClient, database: Database) -> None:
    who = actor(database)
    found = client.get("/v1/me", headers=who.headers())
    assert (found.status_code, found.headers["ETag"], found.json()["support_grants"]) == (200, '"1"', [])
    assert client.patch("/v1/me", headers=keyed(who), json={"display_name": "Sara Nasser"}).status_code == 428
    stale = client.patch(
        "/v1/me", headers={**keyed(who), "If-Match": '"5"'}, json={"display_name": "Sara Nasser"}
    )
    assert stale.status_code == 412
    headers = {**keyed(who), "If-Match": '"1"'}
    done = client.patch("/v1/me", headers=headers, json={"display_name": "Sara Nasser"})
    assert (done.status_code, done.json()["display_name"], done.headers["ETag"]) == (
        200,
        "Sara Nasser",
        '"2"',
    )
    replay = client.patch("/v1/me", headers=headers, json={"display_name": "Sara Nasser"})
    assert (replay.status_code, replay.headers["Idempotent-Replayed"]) == (200, "true")
    bad = client.patch("/v1/me", headers={**keyed(who), "If-Match": '"2"'}, json={"display_name": "<b>x</b>"})
    assert (bad.status_code, bad.json()["errors"][0]["pointer"]) == (422, "/display_name")


def test_a_person_key_never_meets_a_workspace_key(client: TestClient, database: Database) -> None:
    org = organisation(database)
    headers = keyed(org.boss)
    sent = {"user_id": str(org.boss.id)}
    first = client.post(
        f"/v1/organisations/{org.id}/workspaces/{org.first}/admins", headers=headers, json=sent
    )
    other = client.post(
        f"/v1/organisations/{org.id}/workspaces/{org.second}/admins", headers=headers, json=sent
    )
    assert (first.status_code, other.status_code, other.json()["type"]) == (
        200,
        422,
        "/problems/idempotency-key-reused",
    )
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT count(*) FROM core.idempotency WHERE key = %s AND workspace_id IS NULL AND user_id = %s",
            (headers["Idempotency-Key"], org.boss.id),
        ).fetchone()
    assert rows == (1,)


def test_the_invitation_preview_and_accept_follow_the_address(client: TestClient, database: Database) -> None:
    org = organisation(database)
    invited = actor(database)
    sent = client.post(
        f"/v1/organisations/{org.id}/invitations",
        headers=keyed(org.boss),
        json={"invitations": [{"email": invited.email, "role": "viewer", "workspace_ids": [str(org.first)]}]},
    )
    token = set_token(database, sent.json()["data"][0]["id"])
    seen = client.post("/v1/invitations/preview", json={"token": token})
    assert (seen.status_code, seen.headers["Cache-Control"], seen.json()["account_exists"]) == (
        200,
        "no-store",
        True,
    )
    assert seen.json()["workspace_name"] is not None
    assert client.post("/v1/invitations/preview", json={"token": "nothing"}).status_code == 404
    other = actor(database)
    wrong = client.post("/v1/invitations/accept", headers=keyed(other), json={"token": token})
    assert (wrong.status_code, wrong.json()["type"]) == (403, "/problems/invitation-email-mismatch")
    joined = client.post("/v1/invitations/accept", headers=keyed(invited), json={"token": token})
    assert (joined.status_code, joined.json()["joined"], joined.json()["workspace_id"]) == (
        200,
        "workspace",
        str(org.first),
    )
    used = client.post("/v1/invitations/accept", headers=keyed(invited), json={"token": token})
    assert used.status_code == 409


def test_the_preview_is_limited_per_address_before_the_lookup(client: TestClient) -> None:
    codes = [client.post("/v1/invitations/preview", json={"token": f"t{i}"}).status_code for i in range(12)]
    assert codes[-1] == 429
    assert 429 not in codes[:5]


# The signed-in person, request keys by person, and A2's preview and accept against a real database.
