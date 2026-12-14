from collections.abc import Iterator
from uuid import UUID

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.admin.platform import outbound
from cellscribe.modules.admin.platform.sso.store import STORE
from cellscribe.tests.integration import platform_tools as tools
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration
PROVIDER = "https://login.company.example/realms/ops"
TYPED = "typed-in-the-form"


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from tools.client_for(database, patch)


@pytest.fixture(autouse=True)
def empty_store() -> None:
    STORE.records.clear()


def directory(request: httpx2.Request) -> httpx2.Response:
    return httpx2.Response(200, json={"issuer": PROVIDER})


def body(space: UUID, **changes: object) -> dict[str, object]:
    base: dict[str, object] = {
        "enabled": True,
        "protocol": "oidc",
        "provider_url": PROVIDER,
        "client_id": "cellscribe",
        "client_secret": TYPED,
        "domains": ["company.example"],
        "mappings": [{"group": "CellScribe-Engineers", "role": "engineer", "workspace_id": str(space)}],
    }
    return {**base, **changes}


def put(
    client: TestClient, org: UUID, boss: tools.Who, sent: dict[str, object], tag: str = '"1"'
) -> httpx2.Response:
    headers = {**tools.keyed(boss.headers()), "If-Match": tag}
    return client.put(f"/v1/organisations/{org}/sso", headers=headers, json=sent)


def test_company_sign_in_needs_a_passing_test_before_it_goes_on_and_hides_its_secret(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("single_sign_on",))
    url = f"/v1/organisations/{org}/sso"
    first = client.get(url, headers=boss.headers())
    assert (first.status_code, first.headers["ETag"], first.json()["secret_set"]) == (200, '"1"', False)
    assert first.json()["redirect_url"].endswith(f"/broker/org-{org}/endpoint")
    refused = put(client, org, boss, body(spaces[0]))
    assert (refused.status_code, refused.json()["type"]) == (409, "/problems/sso-not-tested")
    monkeypatch.setattr(outbound, "make_client", tools.answering(directory))
    test = {"protocol": "oidc", "provider_url": PROVIDER, "client_id": "cellscribe"}
    tested = client.post(f"{url}/test", headers=tools.keyed(boss.headers()), json=test)
    assert (tested.status_code, tested.json()["result"]) == (200, "passed")
    saved = put(client, org, boss, body(spaces[0]))
    assert (saved.status_code, saved.headers["ETag"]) == (200, '"2"')
    shown = saved.json()
    assert (shown["secret_set"], shown["last_test"]["result"]) == (True, "passed")
    assert shown["mappings"][0]["role"]["label"] == "Engineer"
    assert TYPED not in saved.text
    stale = put(client, org, boss, body(spaces[0], client_secret=None), '"1"')
    assert stale.status_code == 412
    with database.admin() as conn:
        actions = conn.execute(
            "SELECT action, detail::text FROM audit.org_event WHERE organisation_id = %s ORDER BY seq", (org,)
        ).fetchall()
    assert [each[0] for each in actions] == ["sso.tested", "sso.settings_changed"]
    assert TYPED not in str(actions)


def test_a_failed_test_a_private_address_and_a_foreign_workspace_are_refused(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    org, spaces, boss = tools.organisation_with(database, ("single_sign_on",))
    _, foreign, _ = tools.organisation_with(database, ())
    url = f"/v1/organisations/{org}/sso/test"
    sent = {"protocol": "oidc", "provider_url": "https://internal.corp.example", "client_id": "x"}
    private = client.post(url, headers=tools.keyed(boss.headers()), json=sent)
    assert private.json()["errors"][0]["pointer"] == "/provider_url"
    monkeypatch.setattr(outbound, "make_client", tools.answering(lambda _: httpx2.Response(401, text="RAW")))
    down = client.post(url, headers=tools.keyed(boss.headers()), json={**sent, "provider_url": PROVIDER})
    assert (down.json()["result"], down.json()["reason"]) == (
        "failed",
        "The directory refused the client ID.",
    )
    assert "RAW" not in down.text
    off = put(client, org, boss, body(spaces[0], enabled=False, mappings=[]))
    assert off.status_code == 200
    odd = body(foreign[0], enabled=False)
    refused = put(client, org, boss, odd, off.headers["ETag"])
    assert refused.json()["errors"][0]["pointer"] == "/mappings/0/workspace_id"
    old = client.put(
        f"/v1/organisations/{org}/sso",
        headers={**tools.keyed({"Authorization": boss.old_check()["Authorization"]}), "If-Match": '"1"'},
        json=body(spaces[0]),
    )
    assert old.json()["type"] == "/problems/mfa-required"


def test_another_organisation_and_a_workspace_admin_cannot_reach_company_sign_in(
    client: TestClient, database: Database
) -> None:
    org, spaces, _ = tools.organisation_with(database, ("single_sign_on",))
    other_org, _, other_boss = tools.organisation_with(database, ("single_sign_on",))
    url = f"/v1/organisations/{org}/sso"
    assert client.get(url, headers=other_boss.headers()).status_code == 404
    lead = tools.member_of(database, spaces[0], "workspace_admin")
    assert client.get(url, headers=lead.headers()).status_code == 403
    assert (
        client.get(f"/v1/organisations/{other_org}/sso", headers=other_boss.headers()).json()["version"] == 1
    )


# J5's company sign-in end to end: the fresh test gate, mappings kept inside the organisation, no secret out.
