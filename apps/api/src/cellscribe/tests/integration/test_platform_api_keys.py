import hashlib
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration import platform_tools as tools
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from tools.client_for(database, patch)


def new_key(
    client: TestClient,
    space: UUID,
    who: tools.Who,
    days: int = 30,
    scopes: tuple[str, ...] = ("issues:read",),
) -> dict[str, object]:
    expires = (datetime.now(UTC) + timedelta(days=days)).date().isoformat()
    sent = {"name": "Operations agent", "scopes": list(scopes), "expires_on": expires}
    made = client.post(f"/v1/workspaces/{space}/api-keys", headers=tools.keyed(who.headers()), json=sent)
    assert made.status_code == 201, made.text
    found: dict[str, object] = made.json()
    return found


def test_a_key_works_once_created_and_fails_once_revoked(client: TestClient, database: Database) -> None:
    space, admin = tools.workspace_with(database)
    created = new_key(client, space, admin)
    secret = str(created["secret"])
    bearer = {"Authorization": f"Bearer {secret}"}
    assert client.get("/v1/key-probe", headers=bearer).text == f'"{space}"'
    assert client.get("/v1/key-probe-other", headers=bearer).status_code == 403
    key = created["key"]
    assert isinstance(key, dict)
    url = f"/v1/workspaces/{space}/api-keys/{key['id']}"
    assert client.delete(url, headers=admin.headers()).status_code == 204
    dead = client.get("/v1/key-probe", headers=bearer)
    unknown = client.get("/v1/key-probe", headers={"Authorization": f"Bearer cs_{'a' * 43}"})
    assert (dead.status_code, dead.json()["type"]) == (401, "/problems/unauthenticated")
    assert unknown.status_code == 401
    assert dead.json().keys() == unknown.json().keys()
    assert dead.json()["title"] == unknown.json()["title"]
    assert client.delete(url, headers=admin.headers()).status_code == 404
    with database.admin() as conn:
        actions = conn.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s "
            "AND action LIKE 'api_key.%%' ORDER BY seq",
            (space,),
        ).fetchall()
    assert [row[0] for row in actions] == ["api_key.created", "api_key.revoked"]


def test_only_the_hash_is_stored_and_a_replay_hides_the_value(client: TestClient, database: Database) -> None:
    space, admin = tools.workspace_with(database)
    headers = tools.keyed(admin.headers())
    expires = (datetime.now(UTC) + timedelta(days=10)).date().isoformat()
    sent = {"name": "Once", "scopes": ["mcp:read"], "expires_on": expires}
    url = f"/v1/workspaces/{space}/api-keys"
    first = client.post(url, headers=headers, json=sent)
    again = client.post(url, headers=headers, json=sent)
    assert (first.headers["cache-control"], again.json()["secret"]) == ("no-store", None)
    secret = first.json()["secret"]
    with database.admin() as conn:
        row = conn.execute(
            "SELECT key_hash, prefix, name FROM core.api_key WHERE workspace_id = %s", (space,)
        ).fetchone()
    assert row is not None
    assert (
        bytes(row[0] if isinstance(row[0], bytes | memoryview) else b"")
        == hashlib.sha256(secret.encode()).digest()
    )
    assert secret not in str(row)
    assert secret not in client.get(url, headers=admin.headers()).text


def test_a_key_needs_a_fresh_check_the_right_role_and_good_input(
    client: TestClient, database: Database
) -> None:
    space, admin = tools.workspace_with(database)
    engineer = tools.member_of(database, space, "engineer")
    url = f"/v1/workspaces/{space}/api-keys"
    expires = (datetime.now(UTC) + timedelta(days=5)).date().isoformat()
    sent = {"name": "Late", "scopes": ["issues:read"], "expires_on": expires}
    old = client.post(url, headers=tools.keyed(admin.old_check()), json=sent)
    assert (old.status_code, old.json()["type"]) == (403, "/problems/mfa-required")
    assert client.post(url, headers=tools.keyed(engineer.headers()), json=sent).status_code == 403
    past = {**sent, "expires_on": (datetime.now(UTC) - timedelta(days=1)).date().isoformat()}
    refused = client.post(url, headers=tools.keyed(admin.headers()), json=past)
    assert refused.json()["errors"][0]["pointer"] == "/expires_on"
    odd = client.post(
        url, headers=tools.keyed(admin.headers()), json={**sent, "scopes": ["everything:write"]}
    )
    assert odd.json()["errors"][0]["pointer"] == "/scopes"
    scopes = client.get(f"{url}/scopes", headers=admin.headers()).json()
    assert scopes["max_expiry_days"] == 365
    assert len(scopes["data"]) == 3


def test_one_workspace_cannot_see_or_revoke_another_workspaces_keys(
    client: TestClient, database: Database
) -> None:
    space, admin = tools.workspace_with(database)
    other, other_admin = tools.workspace_with(database)
    created = new_key(client, space, admin)
    key = created["key"]
    assert isinstance(key, dict)
    mine = client.get(f"/v1/workspaces/{space}/api-keys", headers=admin.headers()).json()
    theirs = client.get(f"/v1/workspaces/{other}/api-keys", headers=other_admin.headers()).json()
    assert (len(mine["data"]), theirs["data"]) == (1, [])
    stolen = client.delete(f"/v1/workspaces/{other}/api-keys/{key['id']}", headers=other_admin.headers())
    assert stolen.status_code == 404
    outside = client.get(f"/v1/workspaces/{space}/api-keys", headers=other_admin.headers())
    assert outside.status_code == 404
    bearer = {"Authorization": f"Bearer {created['secret']}"}
    assert client.get("/v1/key-probe", headers=bearer).text == f'"{space}"'
    with database.admin() as conn:
        seen = conn.execute("SELECT count(*) FROM core.api_key WHERE workspace_id = %s", (other,)).fetchone()
    assert seen is not None
    assert seen[0] == 0


# J15's keys end to end: shown once, hash only, scopes, fresh check, revoke at once, no cross-workspace reach.
