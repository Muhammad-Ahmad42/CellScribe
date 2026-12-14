from collections.abc import Iterator
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.norm_tools import (
    csv_of,
    days_ago,
    load_file,
    new_feed,
    run_jobs,
    text_day,
)
from cellscribe.tests.integration.sources_tools import KEY, Space, headers_for, new_space

pytestmark = pytest.mark.integration
HEADER = (
    "Date,Cell Name,Cell Availability (%),RRC Setup Success Rate (%),RRC Setup Successes,RRC Setup Attempts"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def line(day: int, cell: str, *values: str) -> str:
    return ",".join([text_day(days_ago(day)), cell, *(values or ("99", "98", "98", "100"))])


def base(space: Space) -> str:
    return f"/v1/workspaces/{space.workspace}"


def fetch(
    client: TestClient, space: Space, path: str, headers: dict[str, str] | None = None
) -> httpx2.Response:
    return client.get(f"{base(space)}{path}", headers=headers or space.admin)


def loaded_space(database: Database, tmp_path: Path) -> tuple[Space, UUID]:
    space = new_space(database)
    feed = new_feed(database, tmp_path, space.workspace)
    load_file(database, feed, csv_of(line(2, "NR_1"), line(2, "NR_2"), header=HEADER))
    file_id = load_file(
        database, feed, csv_of(line(1, "NR_1"), line(1, "NR_2", "/0", "NIL", "", ""), header=HEADER)
    )
    return space, file_id


def first_load(client: TestClient, space: Space) -> dict[str, Any]:
    answer = fetch(client, space, "/loads")
    assert answer.status_code == 200, answer.text
    found: dict[str, Any] = answer.json()
    return found


def test_the_load_list_names_each_day_with_its_newest_load_and_pages(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space, _ = loaded_space(database, tmp_path)
    page = first_load(client, space)
    newest = page["data"][0]
    assert newest["day"] == str(days_ago(1))
    assert newest["state"] == "loaded"
    assert (newest["file_count"], newest["cell_count"], newest["run"], newest["partial"]) == (
        1,
        2,
        None,
        None,
    )
    assert newest["stale"] is None
    assert page["next_cursor"] is None
    assert len(page["data"]) == 2
    one = fetch(client, space, "/loads?limit=1").json()
    assert one["next_cursor"] is not None
    second = fetch(client, space, f"/loads?limit=1&cursor={one['next_cursor']}").json()
    assert second["data"][0]["day"] == str(days_ago(2))
    assert second["next_cursor"] is None
    assert fetch(client, space, "/loads?cursor=zzz").status_code == 422


def test_a_load_reads_with_its_period_files_figures_and_actions(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space, _ = loaded_space(database, tmp_path)
    load_id = first_load(client, space)["data"][0]["id"]
    answer = fetch(client, space, f"/loads/{load_id}")
    assert answer.status_code == 200, answer.text
    body = answer.json()
    assert body["period"] == {"first_day": str(days_ago(1)), "last_day": str(days_ago(1))}
    assert (body["state"], body["health_score"], body["health_missing"], body["run"]) == (
        "loaded",
        50,
        None,
        None,
    )
    assert body["cells"] == {"expected": None, "reported": 2}
    assert body["figures"]["nil_share"] == 0.5
    assert body["figures"]["duplicates_refused"] == 0
    assert [(each["state"], each["via"]) for each in body["files"]] == [("loaded", "upload")]
    assert body["allowed_actions"] == ["start", "replace"]
    assert body["withheld_actions"] == []
    assert body["health_threshold"] == 80
    assert body["rejects"] is None


def test_a_viewer_reads_every_action_withheld(client: TestClient, database: Database, tmp_path: Path) -> None:
    space, _ = loaded_space(database, tmp_path)
    viewer, _ = headers_for(database, space.workspace, "viewer")
    load_id = first_load(client, space)["data"][0]["id"]
    body = fetch(client, space, f"/loads/{load_id}", viewer).json()
    assert body["allowed_actions"] == []
    assert {each["code"] for each in body["withheld_actions"]} == {"missing_capability"}
    days = fetch(client, space, "/load-days", viewer).json()
    assert days["allowed_actions"] == []
    assert [each["action"] for each in days["withheld_actions"]] == [
        "start",
        "upload",
    ]


def test_the_load_days_list_the_current_days_newest_first(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space, _ = loaded_space(database, tmp_path)
    body = fetch(client, space, "/load-days").json()
    assert [each["day"] for each in body["data"]] == [str(days_ago(1)), str(days_ago(2))]
    assert body["data"][0]["file_count"] == 1
    assert body["data"][0]["cells_reported"] == 2
    assert body["data"][1]["health_score"] == 100
    assert body["data"][0]["run"] is None
    assert body["allowed_actions"] == ["start", "upload"]


def test_the_cells_with_findings_come_most_missing_first_and_can_be_searched(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space, _ = loaded_space(database, tmp_path)
    load_id = first_load(client, space)["data"][0]["id"]
    found = fetch(client, space, f"/loads/{load_id}/cells").json()
    assert [each["name"] for each in found["data"]] == ["NR_2"]
    assert found["data"][0]["slash_zero"] == 1
    assert found["data"][0]["nil"] == 1
    assert found["data"][0]["days_expected"] == 1
    assert found["data"][0]["days_reported"] == 1
    assert fetch(client, space, f"/loads/{load_id}/cells?q=nr_1").json()["data"] == []
    assert len(fetch(client, space, f"/loads/{load_id}/cells?q=nr_2").json()["data"]) == 1


def test_a_failed_load_lists_its_rejected_rows_with_texts_and_pages(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space = new_space(database)
    feed = new_feed(database, tmp_path, space.workspace)
    bad = csv_of("not a date,NR_1,1,1,1,1", line(1, ""), line(1, "NR_9"), header=HEADER)
    load_file(database, feed, bad)
    run_jobs(database, tmp_path)
    load_id = first_failed(database, space.workspace)
    body = fetch(client, space, f"/loads/{load_id}").json()
    assert (body["state"], body["health_missing"]["code"], body["figures"]["late_files"]) == (
        "failed",
        "file_unreadable",
        None,
    )
    assert body["rejects"]["total"] == 2
    assert body["rejects"]["data"][0]["row"] == 2
    rejects = fetch(client, space, f"/loads/{load_id}/rejects?limit=1").json()
    assert rejects["data"][0]["reason"] == {"code": "bad_date", "text": "The date can't be read"}
    assert rejects["next_cursor"] is not None
    rest = fetch(client, space, f"/loads/{load_id}/rejects?cursor={rejects['next_cursor']}").json()
    assert rest["data"][0]["reason"]["text"] == "The cell name is missing"
    assert rest["next_cursor"] is None


def first_failed(database: Database, workspace: UUID) -> UUID:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT id FROM intake.load WHERE workspace_id = %s AND state = 'failed' LIMIT 1", (workspace,)
        ).fetchone()
    assert row is not None
    return UUID(str(row[0]))


def test_another_workspace_cannot_see_a_load_and_an_unknown_one_is_404(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space, _ = loaded_space(database, tmp_path)
    other = new_space(database)
    load_id = first_load(client, space)["data"][0]["id"]
    for path in (f"/loads/{load_id}", f"/loads/{load_id}/cells", f"/loads/{load_id}/rejects"):
        assert fetch(client, other, path).status_code == 404
        assert fetch(client, space, path.replace(load_id, str(uuid4()))).status_code == 404
    assert fetch(client, other, "/loads").json()["data"] == []
    assert fetch(client, other, "/load-days").json()["data"] == []


# Tests the load reads and their access rules.
