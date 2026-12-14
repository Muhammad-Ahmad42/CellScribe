from collections.abc import Iterator
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.admin_tools import admin_client, keyed, organisation
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from admin_client(database, patch)


def test_every_users_manage_write_needs_a_fresh_two_step_check(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    invitations = f"/v1/organisations/{org.id}/invitations"
    waiting = uuid4()
    body = {
        "invitations": [
            {"email": "fresh.check@example.com", "role": "viewer", "workspace_ids": [str(org.first)]}
        ]
    }
    urls = [
        (invitations, body),
        (f"{invitations}/{waiting}/resend", None),
        (f"{invitations}/{waiting}/withdraw", None),
        (f"/v1/organisations/{org.id}/users/{org.engineer.id}/deactivate", None),
        (f"/v1/organisations/{org.id}/users/{org.engineer.id}/reactivate", None),
    ]
    for url, payload in urls:
        stale = client.post(url, headers=keyed(org.boss, auth_time=1), json=payload)
        assert (url, stale.status_code, stale.json()["type"]) == (url, 403, "/problems/mfa-required")
        weak = client.post(url, headers=keyed(org.boss, acr="pwd"), json=payload)
        assert (url, weak.status_code) == (url, 403)
    sent = client.post(invitations, headers=keyed(org.boss), json=body)
    assert sent.status_code == 201
    assert client.get(invitations, headers=org.boss.headers(auth_time=1)).status_code == 200


# B167 AD-1 and AD-3: a stale or one-step session is refused on every users.manage write.
