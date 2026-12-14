import uuid
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.admin_tools import Org, actor, admin_client, keyed, organisation
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with pytest.MonkeyPatch.context() as patch:
        yield from admin_client(database, patch)


def body(local: str = "kpi", **changes: str) -> dict[str, str]:
    base = {
        "name": "North region",
        "operator_name": "Sample Telecom",
        "region": "North",
        "time_zone": "Asia/Riyadh",
        "mailbox_local_part": f"{local}-{uuid.uuid4().hex[:8]}",
    }
    return {**base, **changes}


def test_the_organisation_reads_with_an_etag_and_hides_from_outsiders(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    found = client.get(f"/v1/organisations/{org.id}", headers=org.boss.headers())
    assert (found.status_code, found.headers["ETag"], found.json()["workspace_count"]) == (200, '"1"', 2)
    assert found.json()["mailbox_domain"] == "mail.example.test"
    assert client.get(f"/v1/organisations/{org.id}", headers=actor(database).headers()).status_code == 404
    lead = client.get(f"/v1/organisations/{org.id}", headers=org.lead.headers())
    assert (lead.status_code, lead.json()["type"]) == (403, "/problems/forbidden")


def test_a_rename_needs_the_current_version(client: TestClient, database: Database) -> None:
    org = organisation(database)
    url = f"/v1/organisations/{org.id}"
    assert client.patch(url, headers=org.boss.headers(), json={"name": "Renamed"}).status_code == 428
    stale = client.patch(url, headers={**org.boss.headers(), "If-Match": '"7"'}, json={"name": "Renamed"})
    assert stale.status_code == 412
    done = client.patch(url, headers={**org.boss.headers(), "If-Match": '"1"'}, json={"name": "Renamed"})
    assert (done.status_code, done.json()["name"], done.headers["ETag"]) == (200, "Renamed", '"2"')


def test_creating_a_workspace_makes_the_mailbox_and_repeats_once(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    headers = keyed(org.boss)
    sent = body()
    first = client.post(f"/v1/organisations/{org.id}/workspaces", headers=headers, json=sent)
    again = client.post(f"/v1/organisations/{org.id}/workspaces", headers=headers, json=sent)
    assert (first.status_code, again.status_code, again.headers["Idempotent-Replayed"]) == (201, 201, "true")
    assert again.json() == first.json()
    assert first.json()["mailbox"]["address"].endswith("@mail.example.test")
    with database.admin() as admin:
        counts = admin.execute(
            "SELECT (SELECT count(*) FROM core.workspace WHERE organisation_id = %s), "
            "(SELECT count(*) FROM intake.mailbox WHERE workspace_id = %s::uuid), "
            "(SELECT count(*) FROM core.workspace_zone WHERE workspace_id = %s::uuid)",
            (org.id, first.json()["workspace"]["id"], first.json()["workspace"]["id"]),
        ).fetchone()
    assert counts == (3, 1, 1)
    listed = client.get(f"/v1/organisations/{org.id}/workspaces", headers=org.boss.headers()).json()
    assert [row["is_member"] for row in listed["data"]].count(True) == 1
    assert len(listed["data"]) == 3


def test_a_taken_address_leaves_nothing_and_refused_names_name_their_field(
    client: TestClient, database: Database
) -> None:
    org = organisation(database)
    url = f"/v1/organisations/{org.id}/workspaces"
    sent = body()
    assert client.post(url, headers=keyed(org.boss), json=sent).status_code == 201
    taken = client.post(url, headers=keyed(org.boss), json=sent)
    assert (taken.status_code, taken.json()["errors"][0]["pointer"]) == (409, "/mailbox_local_part")
    refused = client.post(
        url,
        headers=keyed(org.boss),
        json=body(name="Click <b>here</b>", operator_name="www.example.com", mailbox_local_part="a--b-cd"),
    )
    pointers = {error["pointer"]: error.get("code") for error in refused.json()["errors"]}
    assert refused.status_code == 422
    assert pointers == {
        "/name": "name_not_allowed",
        "/operator_name": "name_not_allowed",
        "/mailbox_local_part": None,
    }
    reserved = client.post(url, headers=keyed(org.boss), json=body(mailbox_local_part="postmaster"))
    assert reserved.json()["errors"][0]["code"] == "reserved_name"
    with database.admin() as admin:
        found = admin.execute("SELECT count(*) FROM core.workspace WHERE organisation_id = %s", (org.id,))
        assert found.fetchone() == (3,)


def test_another_organisations_admin_cannot_create_or_read(client: TestClient, database: Database) -> None:
    mine, theirs = organisation(database), organisation(database)
    assert (
        client.post(
            f"/v1/organisations/{mine.id}/workspaces", headers=keyed(theirs.boss), json=body()
        ).status_code
        == 404
    )
    assert (
        client.get(f"/v1/organisations/{mine.id}/workspaces", headers=theirs.boss.headers()).status_code
        == 404
    )


def test_an_organisation_admin_makes_themselves_a_workspace_admin_once(
    client: TestClient, database: Database
) -> None:
    org: Org = organisation(database)
    url = f"/v1/organisations/{org.id}/workspaces/{org.first}/admins"
    sent = {"user_id": str(org.boss.id)}
    stale = client.post(url, headers=keyed(org.boss, auth_time=1, amr=None, acr=None), json=sent)
    assert stale.status_code == 403
    done = client.post(url, headers=keyed(org.boss), json=sent)
    assert (done.status_code, done.json()["is_member"], done.json()["admin_count"]) == (200, True, 2)
    assert client.post(url, headers=keyed(org.boss), json=sent).status_code == 409


# The organisation routes of 5.8 against a real database: details, creating a workspace, assigning an admin.
