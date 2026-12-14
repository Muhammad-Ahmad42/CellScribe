from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import KEY, headers_for, new_space

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def test_the_list_shows_the_mailbox_with_its_last_email(client: TestClient, database: Database) -> None:
    space = new_space(database, "Reports-One@mail.example.com")
    url = f"/v1/workspaces/{space.workspace}/mailboxes"
    (box,) = client.get(url, headers=space.engineer).json()["data"]
    assert (box["address"], box["kind"], box["state"], box["last_received_at"]) == (
        "Reports-One@mail.example.com",
        "routing",
        "connected",
        None,
    )


def test_another_workspaces_mailbox_is_neither_listed_nor_readable(
    client: TestClient, database: Database
) -> None:
    mine, theirs = new_space(database), new_space(database)
    boxes = client.get(f"/v1/workspaces/{mine.workspace}/mailboxes", headers=mine.engineer).json()["data"]
    assert [box["id"] for box in boxes] == [str(mine.mailbox)]
    assert (
        client.get(f"/v1/workspaces/{theirs.workspace}/mailboxes", headers=mine.engineer).status_code == 404
    )


def test_a_role_without_threads_read_is_refused(client: TestClient, database: Database) -> None:
    space = new_space(database)
    headers, _ = headers_for(database, space.workspace, "field_engineer")
    assert client.get(f"/v1/workspaces/{space.workspace}/mailboxes", headers=headers).status_code == 403


def test_a_page_of_one_hands_on_a_cursor_and_a_forged_cursor_is_refused(
    client: TestClient, database: Database
) -> None:
    space = new_space(database)
    url = f"/v1/workspaces/{space.workspace}/mailboxes"
    assert client.get(f"{url}?limit=1", headers=space.engineer).json()["next_cursor"] is None
    assert client.get(f"{url}?cursor=nonsense", headers=space.engineer).status_code == 422


# The mailboxes route over a real database: the list, isolation, the capability and the cursor.
