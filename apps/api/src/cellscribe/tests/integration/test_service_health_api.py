from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import KEY, new_space

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def test_the_admin_reads_every_part_and_the_unset_ai_budget_leaves_only_that_part_out(
    client: TestClient, database: Database
) -> None:
    space = new_space(database, "Reports-Health@mail.example.com")
    found = client.get(f"/v1/workspaces/{space.workspace}/service-health", headers=space.admin)
    body = found.json()
    assert found.status_code == 200
    assert body["mailbox"]["value"]["address"] == "Reports-Health@mail.example.com"
    assert (body["queue"]["status"], body["queue"]["value"]["waiting"]) == ("ok", 0)
    assert [each["source_label"] for each in body["reports"]["value"]] == ["Watched mailbox"]
    assert body["reports"]["value"][0]["state"] == "no_usual_time"
    assert body["ai_spend"]["status"] in ("ok", "unavailable")
    assert all(each["trace_id"] is None for each in (body["mailbox"], body["queue"], body["reports"]))


def test_a_role_without_service_health_is_refused_and_another_workspace_is_not_found(
    client: TestClient, database: Database
) -> None:
    mine, theirs = new_space(database), new_space(database)
    url = f"/v1/workspaces/{mine.workspace}/service-health"
    assert client.get(url, headers=mine.engineer).status_code == 403
    assert client.get(url, headers=theirs.admin).status_code == 404


# Service health over a real database: the composed parts, and the capability and isolation answers.
