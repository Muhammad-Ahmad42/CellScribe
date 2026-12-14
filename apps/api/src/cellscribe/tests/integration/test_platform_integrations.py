from collections.abc import Iterator
from uuid import UUID

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.admin.platform import crypt, outbound
from cellscribe.tests.integration import platform_tools as tools
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
HIDDEN = "client-secret-not-real"


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from tools.client_for(database, patch)


def servicenow(**changes: object) -> dict[str, object]:
    body: dict[str, object] = {
        "kind": "servicenow",
        "name": "ServiceNow · Operations",
        "address": "https://ops.service-now.example",
        "account": None,
        "client_id": "cellscribe-ops",
        "channel": None,
        "secret": HIDDEN,
    }
    return {**body, **changes}


def connect(client: TestClient, space: UUID, who: tools.Who, body: dict[str, object]) -> httpx2.Response:
    url = f"/v1/workspaces/{space}/integrations"
    return client.post(url, headers=tools.keyed(who.headers()), json=body)


def assert_sealed(database: Database, integration_id: str) -> None:
    with database.admin() as conn:
        stored = conn.execute(
            "SELECT secret_enc FROM core.integration WHERE id = %s", (integration_id,)
        ).fetchone()
    assert stored is not None
    sealed = stored[0]
    assert isinstance(sealed, bytes | memoryview)
    assert bytes(sealed) != HIDDEN.encode()
    assert crypt.unseal(bytes(sealed)) == HIDDEN


def test_a_connection_is_made_sealed_tested_and_never_shows_its_secret(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    space, admin = tools.workspace_with(database)
    made = connect(client, space, admin, servicenow())
    assert made.status_code == 201, made.text
    row = made.json()
    assert (row["status"], row["secret_set"], row["last_tested_at"]) == ("not_tested", True, None)
    assert HIDDEN not in made.text
    assert_sealed(database, row["id"])
    monkeypatch.setattr(outbound, "make_client", tools.answering(lambda _: httpx2.Response(200)))
    test_url = f"/v1/workspaces/{space}/integrations/{row['id']}/test"
    passed = client.post(test_url, headers=tools.keyed(admin.headers()))
    assert (passed.status_code, passed.json()["status"]) == (200, "connected")
    monkeypatch.setattr(outbound, "make_client", tools.answering(lambda _: httpx2.Response(503, text="BOOM")))
    failed = client.post(test_url, headers=tools.keyed(admin.headers())).json()
    assert failed["status"] == "needs_attention"
    assert failed["last_failure"].startswith("ServiceNow · Operations didn't answer.")
    assert "BOOM" not in str(failed)
    listed = client.get(f"/v1/workspaces/{space}/integrations", headers=admin.headers()).json()
    assert listed["kind_options"][0]["kind"] == "servicenow"
    assert HIDDEN not in str(listed)
    with database.admin() as conn:
        actions = conn.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s AND action LIKE 'integration.%%' "
            "ORDER BY seq",
            (space,),
        ).fetchall()
    assert [each[0] for each in actions] == [
        "integration.connected",
        "integration.tested",
        "integration.tested",
    ]


def test_an_address_inside_the_network_a_missing_field_and_an_unknown_kind_are_refused(
    client: TestClient, database: Database
) -> None:
    space, admin = tools.workspace_with(database)
    inside = connect(client, space, admin, servicenow(address="https://internal.corp.example"))
    assert inside.json()["errors"][0]["pointer"] == "/address"
    plain = connect(client, space, admin, servicenow(address="http://ops.service-now.example"))
    assert plain.json()["errors"][0]["pointer"] == "/address"
    bare = connect(client, space, admin, servicenow(client_id=None))
    assert bare.json()["errors"][0]["pointer"] == "/client_id"
    other = connect(client, space, admin, servicenow(kind="other_ticketing"))
    assert other.json()["errors"][0]["pointer"] == "/kind"
    assert connect(client, space, admin, servicenow()).status_code == 201
    twice = connect(client, space, admin, servicenow())
    assert twice.json()["errors"][0]["pointer"] == "/name"
    old = client.post(
        f"/v1/workspaces/{space}/integrations", headers=tools.keyed(admin.old_check()), json=servicenow()
    )
    assert old.json()["type"] == "/problems/mfa-required"


def test_a_redirect_to_a_private_address_fails_the_test(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    space, admin = tools.workspace_with(database)
    row = connect(client, space, admin, servicenow()).json()

    def handler(request: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(302, headers={"location": "https://internal.corp.example/x"})

    monkeypatch.setattr(outbound, "make_client", tools.answering(handler))
    url = f"/v1/workspaces/{space}/integrations/{row['id']}/test"
    done = client.post(url, headers=tools.keyed(admin.headers())).json()
    assert done["status"] == "needs_attention"
    assert "private network" in done["last_failure"]


def test_one_workspace_cannot_list_or_test_another_workspaces_connections(
    client: TestClient, database: Database
) -> None:
    space, admin = tools.workspace_with(database)
    other, other_admin = tools.workspace_with(database)
    row = connect(client, space, admin, servicenow()).json()
    theirs = client.get(f"/v1/workspaces/{other}/integrations", headers=other_admin.headers()).json()
    assert theirs["data"] == []
    reach = f"/v1/workspaces/{other}/integrations/{row['id']}/test"
    assert client.post(reach, headers=tools.keyed(other_admin.headers())).status_code == 404
    engineer = tools.member_of(database, space, "engineer")
    seen = client.get(f"/v1/workspaces/{space}/integrations", headers=engineer.headers()).json()
    assert (seen["allowed_actions"], len(seen["data"])) == ([], 1)
    denied = connect(client, space, engineer, servicenow(name="Another"))
    assert denied.status_code == 403
    with database.admin() as conn:
        count = conn.execute(
            "SELECT count(*) FROM core.integration WHERE workspace_id = %s", (other,)
        ).fetchone()
    assert count is not None
    assert count[0] == 0


# J15's connections end to end: sealed secret, a test that never echoes upstream, private addresses refused.
