from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.admin_tools import actor, admin_client, keyed, organisation
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from admin_client(database, patch)


def test_memberships_list_add_change_and_end(client: TestClient, database: Database) -> None:
    org = organisation(database)
    base = f"/v1/organisations/{org.id}/memberships"
    listed = client.get(base, headers=org.boss.headers()).json()
    assert len(listed["data"]) == 3
    assert client.get(base, headers=org.lead.headers()).status_code == 403
    candidates = client.get(f"{base}/candidates?workspace={org.second}", headers=org.boss.headers()).json()
    assert str(org.engineer.id) in [person["id"] for person in candidates["data"]]
    added = client.post(
        base,
        headers=keyed(org.boss),
        json={"workspace_id": str(org.second), "user_id": str(org.engineer.id), "role": "viewer"},
    )
    assert (added.status_code, added.json()["role"]["key"], added.headers["ETag"]) == (201, "viewer", '"1"')
    again = client.post(
        base,
        headers=keyed(org.boss),
        json={"workspace_id": str(org.second), "user_id": str(org.engineer.id), "role": "viewer"},
    )
    assert (again.status_code, again.json()["errors"][0]["code"]) == (409, "already_member")
    url = f"{base}/{added.json()['id']}"
    assert client.patch(url, headers=org.boss.headers(), json={"role": "reviewer"}).status_code == 428
    stale = client.patch(url, headers={**org.boss.headers(), "If-Match": '"9"'}, json={"role": "reviewer"})
    assert stale.status_code == 412
    changed = client.patch(url, headers={**org.boss.headers(), "If-Match": '"1"'}, json={"role": "reviewer"})
    assert (changed.status_code, changed.json()["role"]["key"], changed.headers["ETag"]) == (
        200,
        "reviewer",
        '"2"',
    )
    ended = client.post(f"{url}/end", headers=keyed(org.boss))
    assert (ended.status_code, ended.json()["devices_revoked"]) == (200, 0)
    assert client.post(f"{url}/end", headers=keyed(org.boss)).status_code == 404


def test_the_last_workspace_admin_is_kept_and_a_stale_check_is_refused(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    base = f"/v1/organisations/{org.id}/memberships"
    rows = client.get(f"{base}?workspace={org.first}", headers=org.boss.headers()).json()["data"]
    admin_row = next(row for row in rows if row["role"]["key"] == "workspace_admin")
    assert admin_row["withheld_actions"][0]["code"] == "last_workspace_admin"
    kept = client.post(f"{base}/{admin_row['id']}/end", headers=keyed(org.boss))
    assert (kept.status_code, kept.json()["type"]) == (409, "/problems/last-workspace-admin")
    stale = client.post(f"{base}/{admin_row['id']}/end", headers=keyed(org.boss, auth_time=1))
    assert (stale.status_code, stale.json()["type"]) == (403, "/problems/mfa-required")


def test_the_options_open_with_either_capability_and_not_to_a_member(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    url = f"/v1/organisations/{org.id}/memberships/options"
    found = client.get(url, headers=org.boss.headers())
    assert (found.status_code, len(found.json()["workspaces"])) == (200, 2)
    assert client.get(url, headers=org.lead.headers()).status_code == 403
    assert client.get(url, headers=actor(database).headers()).status_code == 404


def test_deactivation_refuses_three_cases_then_ends_access_and_withdraws_invitations(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    base = f"/v1/organisations/{org.id}/users"
    own = client.post(f"{base}/{org.boss.id}/deactivate", headers=keyed(org.boss))
    assert (own.status_code, own.json()["type"]) == (409, "/problems/own-account")
    last = client.post(f"{base}/{org.lead.id}/deactivate", headers=keyed(org.boss))
    assert (last.status_code, last.json()["type"]) == (409, "/problems/last-workspace-admin")
    sent = client.post(
        f"/v1/organisations/{org.id}/invitations",
        headers=keyed(org.boss),
        json={
            "invitations": [
                {"email": org.engineer.email, "role": "viewer", "workspace_ids": [str(org.second)]}
            ]
        },
    )
    assert sent.status_code == 201
    done = client.post(f"{base}/{org.engineer.id}/deactivate", headers=keyed(org.boss))
    assert (done.status_code, done.json()["state"], done.json()["memberships"]) == (200, "deactivated", [])
    listing = client.get(f"/v1/organisations/{org.id}/invitations", headers=org.boss.headers()).json()
    assert [row["state"] for row in listing["data"]] == ["withdrawn"]
    people = client.get(base, headers=org.boss.headers()).json()
    assert people["total"] == 3
    back = client.post(f"{base}/{org.engineer.id}/reactivate", headers=keyed(org.boss))
    assert (back.status_code, back.json()["state"]) == (200, "active")
    assert client.post(f"{base}/{org.engineer.id}/reactivate", headers=keyed(org.boss)).status_code == 409


def test_sending_checks_the_whole_batch_then_lists_resends_and_withdraws(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    url = f"/v1/organisations/{org.id}/invitations"
    good = {"email": "new.person@example.com", "role": "reviewer", "workspace_ids": [str(org.first)]}
    bad = {"email": "x@example.com", "role": "reviewer", "workspace_ids": [str(org.first)]}
    member = {"email": org.engineer.email, "role": "viewer", "workspace_ids": [str(org.first)]}
    refused = client.post(url, headers=keyed(org.boss), json={"invitations": [good, member]})
    assert refused.status_code == 422
    assert refused.json()["errors"][0]["pointer"] == "/invitations/1/workspace_ids/0"
    assert refused.json()["errors"][0]["code"] == "already_member"
    assert client.get(url, headers=org.boss.headers()).json()["total"] == 0
    sent = client.post(url, headers=keyed(org.boss), json={"invitations": [good, bad]})
    assert (sent.status_code, len(sent.json()["data"])) == (201, 2)
    dup = client.post(url, headers=keyed(org.boss), json={"invitations": [good]})
    assert dup.json()["errors"][0]["code"] == "invitation_waiting"
    first = sent.json()["data"][0]["id"]
    resent = client.post(f"{url}/{first}/resend", headers=keyed(org.boss))
    assert (resent.status_code, resent.json()["state"]) == (200, "waiting")
    withdrawn = client.post(f"{url}/{first}/withdraw", headers=keyed(org.boss))
    assert (withdrawn.status_code, withdrawn.json()["state"]) == (200, "withdrawn")
    assert client.post(f"{url}/{first}/withdraw", headers=keyed(org.boss)).status_code == 409
    by_workspace = client.get(f"/v1/workspaces/{org.first}/invitations", headers=org.lead.headers())
    assert by_workspace.status_code == 403
    assert len(client.get(url, headers=org.boss.headers()).json()["data"]) == 2


def test_the_role_table_opens_to_a_member_of_the_organisation(client: TestClient, database: Database) -> None:
    org = organisation(database)
    url = f"/v1/organisations/{org.id}/roles"
    found = client.get(url, headers=org.lead.headers())
    assert (found.status_code, found.json()["roles"][0]["key"]) == (200, "organisation_admin")
    assert client.get(url, headers=actor(database).headers()).status_code == 404


# The people routes of 5.8: memberships, deactivation, invitations and the role table.
