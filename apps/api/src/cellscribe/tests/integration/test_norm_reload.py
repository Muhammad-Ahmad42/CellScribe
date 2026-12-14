from collections.abc import Iterator
from pathlib import Path
from uuid import UUID, uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.norm_tools import csv_of, days_ago, load_file, new_feed, run_jobs, text_day
from cellscribe.tests.integration.sources_tools import KEY, Space, audit_actions, new_space

pytestmark = pytest.mark.integration
HEADER = (
    "Date,Cell Name,Cell Availability (%),RRC Setup Success Rate (%),RRC Setup Successes,RRC Setup Attempts"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def reload(
    client: TestClient,
    space: Space,
    file_id: UUID,
    headers: dict[str, str] | None = None,
    key: str | None = None,
) -> httpx2.Response:
    sent = {**(headers or space.admin), "Idempotency-Key": key or str(uuid4())}
    return client.post(f"/v1/workspaces/{space.workspace}/files/{file_id}/loads", headers=sent)


def failed_file(database: Database, tmp_path: Path) -> tuple[Space, UUID]:
    space = new_space(database)
    feed = new_feed(database, tmp_path, space.workspace)
    bad = csv_of("not a date,NR_1,1,1,1,1", header=HEADER)
    return space, load_file(database, feed, bad)


def test_a_failed_file_loads_again_as_a_new_load_and_the_answer_replays(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space, file_id = failed_file(database, tmp_path)
    answer = reload(client, space, file_id, key="same-key")
    assert answer.status_code == 202, answer.text
    body = answer.json()
    assert body["file_id"] == str(file_id)
    assert body["job"]["id"].isdigit()
    assert reload(client, space, file_id, key="same-key").json() == body
    with database.admin() as admin:
        loads = admin.execute("SELECT id, state FROM intake.load WHERE file_id = %s", (file_id,)).fetchall()
        assert len(loads) == 2
        assert body["load_id"] in {str(each[0]) for each in loads}
        keys = admin.execute(
            "SELECT count(*) FROM core.job WHERE workspace_id = %s AND dedupe_key LIKE %s",
            (space.workspace, f"%load:{body['load_id']}"),
        ).fetchone()
        assert keys == (1,)
        assert audit_actions(admin, space.workspace).count("file.reloaded") == 1
    run_jobs(database, tmp_path)
    with database.admin() as admin:
        states = admin.execute(
            "SELECT state FROM intake.load WHERE file_id = %s ORDER BY started_at", (file_id,)
        ).fetchall()
        assert [each[0] for each in states] == ["failed", "failed"]


def test_a_file_that_loaded_or_is_loading_cannot_load_again(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space = new_space(database)
    feed = new_feed(database, tmp_path, space.workspace)
    good = load_file(
        database,
        feed,
        csv_of(",".join([text_day(days_ago(1)), "NR_1", "99", "98", "98", "100"]), header=HEADER),
    )
    refused = reload(client, space, good)
    assert refused.status_code == 409
    assert refused.json()["type"] == "/problems/file-not-reloadable"
    assert refused.json()["detail"] == "This file's last load didn't fail, so it can't be loaded again."
    other, failed = failed_file(database, tmp_path)
    assert reload(client, other, failed).status_code == 202
    running = reload(client, other, failed)
    assert running.status_code == 409
    assert running.json()["detail"] == "A load of this file is still running."


def test_loading_again_needs_the_manage_capability_and_a_file_of_the_workspace(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space, file_id = failed_file(database, tmp_path)
    assert reload(client, space, file_id, space.engineer).status_code == 403
    assert reload(client, new_space(database), file_id).status_code == 404
    assert reload(client, space, uuid4()).status_code == 404


# Tests loading a file again.
