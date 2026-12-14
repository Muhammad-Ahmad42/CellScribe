import json
import threading
from collections.abc import Iterator
from datetime import timedelta
from uuid import uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import (
    KEY,
    Space,
    add_file,
    headers_for,
    new_space,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def base(space: Space) -> str:
    return f"/v1/workspaces/{space.workspace}"


def patch(
    client: TestClient, space: Space, body: dict[str, object], version: str = '"1"', key: str | None = None
) -> httpx2.Response:
    headers = {**space.admin, "Idempotency-Key": key or str(uuid4()), "If-Match": version}
    return client.patch(f"{base(space)}/sources/{space.mailbox_source}", json=body, headers=headers)


@pytest.mark.parametrize("query", ["limit=0", "limit=201", "limit=x", "cursor=", "cursor=AAAA"])
def test_sources_qa_bad_list_parameters_are_422(client: TestClient, database: Database, query: str) -> None:
    space = new_space(database)
    assert client.get(f"{base(space)}/sources?{query}", headers=space.admin).status_code == 422
    assert client.get(f"{base(space)}/mailboxes?{query}", headers=space.admin).status_code == 422


@pytest.mark.parametrize("role", ["manager", "reviewer", "viewer", "engineer", "workspace_admin"])
def test_sources_qa_every_reader_role_lists_and_only_the_admin_manages(
    client: TestClient, database: Database, role: str
) -> None:
    space = new_space(database)
    headers, _ = headers_for(database, space.workspace, role)
    assert client.get(f"{base(space)}/sources", headers=headers).status_code == 200
    assert client.get(f"{base(space)}/mailboxes", headers=headers).status_code == 200
    sent = {**headers, "Idempotency-Key": str(uuid4()), "If-Match": '"1"'}
    url = f"{base(space)}/sources/{space.mailbox_source}"
    answer = client.patch(url, json={"paused": True}, headers=sent)
    assert answer.status_code == (200 if role == "workspace_admin" else 403)


@pytest.mark.parametrize("role", ["field_engineer", "care_agent"])
def test_sources_qa_roles_without_sources_read_are_refused(
    client: TestClient, database: Database, role: str
) -> None:
    space = new_space(database)
    headers, _ = headers_for(database, space.workspace, role)
    assert client.get(f"{base(space)}/sources", headers=headers).status_code == 403


def test_sources_qa_no_token_is_401_and_a_non_member_is_404(client: TestClient, database: Database) -> None:
    space, other = new_space(database), new_space(database)
    assert client.get(f"{base(space)}/sources").status_code == 401
    assert client.get(f"{base(space)}/mailboxes").status_code == 401
    assert client.get(f"{base(space)}/sources", headers=other.admin).status_code == 404
    assert client.get(f"{base(space)}/mailboxes", headers=other.admin).status_code == 404


def test_sources_qa_a_reused_key_with_another_body_is_422(client: TestClient, database: Database) -> None:
    space = new_space(database)
    key = str(uuid4())
    assert patch(client, space, {"paused": True}, key=key).status_code == 200
    again = patch(client, space, {"usual_arrival": "06:00"}, '"2"', key=key)
    assert again.status_code == 422
    assert "idempotency" in again.json()["type"]


def test_sources_qa_a_replay_writes_one_audit_event_with_old_and_new(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    key = str(uuid4())
    patch(client, space, {"paused": True}, key=key)
    patch(client, space, {"paused": True}, key=key)
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT actor, detail FROM audit.event WHERE workspace_id = %s AND action = 'source.updated'",
            (space.workspace,),
        ).fetchall()
    assert len(rows) == 1
    assert rows[0][0] == str(space.admin_id)
    detail = rows[0][1] if isinstance(rows[0][1], dict) else json.loads(str(rows[0][1]))
    assert detail["old"]["paused"] is False
    assert detail["new"]["paused"] is True


def test_sources_qa_a_malformed_or_unknown_id_is_404(client: TestClient, database: Database) -> None:
    space = new_space(database)
    headers = {**space.admin, "Idempotency-Key": "a", "If-Match": '"1"'}
    bad = client.patch(f"{base(space)}/sources/nope", json={"paused": True}, headers=headers)
    assert bad.status_code in (404, 422)
    unknown = client.patch(f"{base(space)}/sources/{uuid7()}", json={"paused": True}, headers=headers)
    assert unknown.status_code == 404


def test_sources_qa_weak_and_wildcard_if_match(client: TestClient, database: Database) -> None:
    space = new_space(database)
    assert patch(client, space, {"paused": True}, 'W/"1"').status_code == 412
    assert patch(client, space, {"paused": True}, "*").status_code == 200
    assert patch(client, space, {"paused": False}, '"9", "2"').status_code == 200


def test_sources_qa_two_writers_with_one_version_give_one_winner(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    codes: list[int] = []

    def go(body: dict[str, object]) -> None:
        codes.append(patch(client, space, body).status_code)

    threads = [threading.Thread(target=go, args=(b,)) for b in ({"paused": True}, {"usual_arrival": "05:00"})]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert sorted(codes) == [200, 412]


def test_sources_qa_pausing_a_disconnected_mailbox_leaves_the_mailbox_disconnected(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    with database.admin() as admin:
        admin.execute("UPDATE intake.mailbox SET state = 'disconnected' WHERE id = %s", (space.mailbox,))
    body = patch(client, space, {"paused": True}).json()
    assert (body["state"], body["mailbox"]["state"]) == ("disconnected", "disconnected")
    back = patch(client, space, {"paused": False}, '"2"').json()
    assert back["mailbox"]["state"] == "disconnected"


def test_sources_qa_a_failed_file_makes_the_source_failing_with_a_reason(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    with database.admin() as admin:
        found = add_file(admin, space, space.mailbox_source, timedelta(hours=1), "failed")
        admin.execute(
            "UPDATE intake.file SET failure_code = 'attempts_exhausted', failure_trace = %s WHERE id = %s",
            ("a" * 32, found),
        )
    (source,) = client.get(f"{base(space)}/sources", headers=space.admin).json()["data"]
    assert source["state"] == "failing"
    assert source["last_file"]["state"] == "failed"
    assert source["last_file"]["reason"]
    assert source["last_file"]["health_score"] is None


def test_sources_qa_the_list_never_shows_another_workspaces_file_or_message(
    client: TestClient, database: Database
) -> None:
    mine, theirs = new_space(database), new_space(database)
    with database.admin() as admin:
        add_file(admin, theirs, theirs.mailbox_source, timedelta(hours=1))
    (source,) = client.get(f"{base(mine)}/sources", headers=mine.admin).json()["data"]
    assert source["last_file"] is None
    assert source["state"] == "waiting"


def test_sources_qa_the_response_has_no_unlisted_field(client: TestClient, database: Database) -> None:
    space = new_space(database)
    (source,) = client.get(f"{base(space)}/sources", headers=space.admin).json()["data"]
    expected = "id kind name state paused_at paused_by usual_arrival last_file last_test mailbox version"
    expected += " allowed_actions withheld_actions"
    assert set(source) == set(expected.split())
    assert set(source["mailbox"]) == {"id", "address", "kind", "state", "state_since", "last_received_at"}


# QA checks of the sources routes: parameters, roles, replay and audit, concurrency, states and tenancy.
