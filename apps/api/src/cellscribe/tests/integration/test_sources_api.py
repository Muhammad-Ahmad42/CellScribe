from collections.abc import Iterator
from datetime import timedelta
from typing import Any
from uuid import UUID, uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.sources_tools import (
    KEY,
    Space,
    add_file,
    audit_actions,
    midday_zone,
    new_space,
    set_zone,
)

pytestmark = pytest.mark.integration
UPLOAD = (
    "INSERT INTO intake.source (id, workspace_id, kind, name) "
    "VALUES (gen_random_uuid(), %s, 'upload', 'Uploads') RETURNING id"
)
ARRIVAL = (
    "UPDATE intake.source SET usual_arrival = (now() AT TIME ZONE %s + %s::interval)::time WHERE id = %s"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def base(space: Space) -> str:
    return f"/v1/workspaces/{space.workspace}"


def listed(client: TestClient, space: Space, who: str = "admin") -> list[Any]:
    headers = space.admin if who == "admin" else space.engineer
    answer = client.get(f"{base(space)}/sources", headers=headers)
    assert answer.status_code == 200, answer.text
    found: list[Any] = answer.json()["data"]
    return found


def patch(
    client: TestClient, space: Space, body: dict[str, object], version: str | None = '"1"'
) -> httpx2.Response:
    headers = {**space.admin, "Idempotency-Key": str(uuid4())}
    if version is not None:
        headers["If-Match"] = version
    return client.patch(f"{base(space)}/sources/{space.mailbox_source}", json=body, headers=headers)


def add_upload(admin: Admin, space: Space) -> UUID:
    row = admin.execute(UPLOAD, (space.workspace,)).fetchone()
    assert row is not None
    return UUID(str(row[0]))


def test_the_list_shows_the_mailbox_source_waiting_for_a_first_file(
    client: TestClient, database: Database
) -> None:
    (source,) = listed(client, new_space(database))
    assert (source["kind"], source["state"]) == ("mailbox", "waiting")
    assert (source["last_file"], source["last_test"]) == (None, None)
    assert source["allowed_actions"] == ["pause", "set_usual_arrival"]
    assert [item["code"] for item in source["withheld_actions"]] == ["nothing_arrived"]
    assert source["mailbox"]["state"] == "connected"


def test_an_engineer_reads_every_action_withheld(client: TestClient, database: Database) -> None:
    (source,) = listed(client, new_space(database), "engineer")
    assert source["allowed_actions"] == []
    assert {item["code"] for item in source["withheld_actions"]} == {"missing_capability"}


def test_the_mailbox_comes_first_and_pages_follow_a_cursor(client: TestClient, database: Database) -> None:
    space = new_space(database)
    with database.admin() as admin:
        add_upload(admin, space)
    assert [item["kind"] for item in listed(client, space)] == ["mailbox", "upload"]
    first = client.get(f"{base(space)}/sources?limit=1", headers=space.admin).json()
    assert [item["kind"] for item in first["data"]] == ["mailbox"]
    url = f"{base(space)}/sources?limit=1&cursor={first['next_cursor']}"
    second = client.get(url, headers=space.admin).json()
    assert [item["kind"] for item in second["data"]] == ["upload"]
    assert second["next_cursor"] is None


def test_late_follows_the_workspace_zone_and_the_usual_arrival(
    client: TestClient, database: Database
) -> None:
    space, zone = new_space(database), midday_zone()
    with database.admin() as admin:
        set_zone(admin, space.workspace, zone)
        add_file(admin, space, space.mailbox_source, timedelta(days=1))
        admin.execute(ARRIVAL, (zone, "-60 minutes", space.mailbox_source))
    assert listed(client, space)[0]["state"] == "late"
    with database.admin() as admin:
        admin.execute(ARRIVAL, (zone, "60 minutes", space.mailbox_source))
    assert listed(client, space)[0]["state"] == "receiving"


def test_a_missing_if_match_is_428_and_a_stale_one_is_412(client: TestClient, database: Database) -> None:
    space = new_space(database)
    assert patch(client, space, {"paused": True}, None).status_code == 428
    stale = patch(client, space, {"paused": True}, '"7"')
    assert (stale.status_code, stale.json()["type"]) == (412, "/problems/content-changed")
    assert listed(client, space)[0]["state"] == "waiting"


def test_pause_then_resume_moves_the_version_the_mailbox_and_the_audit(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    paused = patch(client, space, {"paused": True})
    body = paused.json()
    assert (paused.status_code, paused.headers["ETag"]) == (200, '"2"')
    assert (body["state"], body["version"], body["mailbox"]["state"]) == ("paused", 2, "paused")
    assert body["paused_by"]["id"] == str(space.admin_id)
    assert body["allowed_actions"] == ["resume", "set_usual_arrival"]
    boxes = client.get(f"{base(space)}/mailboxes", headers=space.engineer).json()["data"]
    assert [(box["id"], box["state"]) for box in boxes] == [(str(space.mailbox), "paused")]
    resumed = patch(client, space, {"paused": False}, '"2"').json()
    assert (resumed["state"], resumed["paused_at"], resumed["paused_by"]) == ("waiting", None, None)
    assert resumed["version"] == 3
    with database.admin() as admin:
        assert audit_actions(admin, space.workspace).count("source.updated") == 2


def test_a_change_that_changes_nothing_keeps_the_version(client: TestClient, database: Database) -> None:
    answer = patch(client, new_space(database), {"paused": False})
    assert (answer.status_code, answer.json()["version"]) == (200, 1)


def test_the_usual_arrival_is_set_and_cleared(client: TestClient, database: Database) -> None:
    space = new_space(database)
    assert patch(client, space, {"usual_arrival": "06:00"}).json()["usual_arrival"] == "06:00"
    assert patch(client, space, {"usual_arrival": None}, '"2"').json()["usual_arrival"] is None
    assert patch(client, space, {"usual_arrival": "25:00"}, '"3"').status_code == 422
    assert patch(client, space, {}, '"3"').status_code == 422


def test_uploads_cannot_be_paused(client: TestClient, database: Database) -> None:
    space = new_space(database)
    with database.admin() as admin:
        upload = add_upload(admin, space)
    headers = {**space.admin, "Idempotency-Key": str(uuid4()), "If-Match": '"1"'}
    answer = client.patch(f"{base(space)}/sources/{upload}", json={"paused": True}, headers=headers)
    assert (answer.status_code, answer.json()["errors"][0]["pointer"]) == (422, "/paused")


def test_an_engineer_cannot_update_and_a_key_is_required(client: TestClient, database: Database) -> None:
    space = new_space(database)
    url = f"{base(space)}/sources/{space.mailbox_source}"
    headers = {**space.engineer, "Idempotency-Key": "k", "If-Match": '"1"'}
    assert client.patch(url, json={"paused": True}, headers=headers).status_code == 403
    keyless = client.patch(url, json={"paused": True}, headers={**space.admin, "If-Match": '"1"'})
    assert keyless.status_code == 422


def test_a_replayed_key_answers_once(client: TestClient, database: Database) -> None:
    space = new_space(database)
    headers = {**space.admin, "Idempotency-Key": str(uuid4()), "If-Match": '"1"'}
    url = f"{base(space)}/sources/{space.mailbox_source}"
    first = client.patch(url, json={"paused": True}, headers=headers)
    again = client.patch(url, json={"paused": True}, headers=headers)
    assert (first.status_code, again.status_code) == (200, 200)
    assert again.headers["Idempotent-Replayed"] == "true"
    assert again.json()["version"] == 2


def test_another_workspaces_source_is_not_found_and_not_listed(
    client: TestClient, database: Database
) -> None:
    mine, theirs = new_space(database), new_space(database)
    url = f"{base(mine)}/sources/{theirs.mailbox_source}"
    headers = {**mine.admin, "Idempotency-Key": "z", "If-Match": '"1"'}
    answer = client.patch(url, json={"paused": True}, headers=headers)
    assert (answer.status_code, answer.json()["type"]) == (404, "/problems/not-found")
    assert [item["id"] for item in listed(client, mine)] == [str(mine.mailbox_source)]
    assert client.get(f"{base(theirs)}/sources", headers=mine.admin).status_code == 404


# The sources routes over a real database: list, late in the zone, 412 and 428, pause and resume, isolation.
