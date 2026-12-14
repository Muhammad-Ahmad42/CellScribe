from collections.abc import Iterator
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.upload_tools import (
    CSV,
    counts,
    post,
    storage_app,
    stored_objects,
    uploader,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("uploads")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(storage_app(database, root), raise_server_exceptions=False) as found:
        yield found


def fresh(database: Database, role: str = "engineer") -> tuple[UUID, dict[str, str]]:
    workspace = new_workspace(database)
    return workspace, uploader(database, workspace, role)


def unique_csv() -> bytes:
    return CSV + f"{uuid7()}\n".encode()


def test_an_upload_is_received_stored_queued_audited_and_answered_202(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    data = unique_csv()
    reply = post(client, workspace, headers, data, {"name": "dir\\KPI_18Nov.csv"})
    body = reply.json()
    assert reply.status_code == 202
    assert body["file"]["name"] == "KPI_18Nov.csv"
    assert (body["file"]["state"], body["file"]["step"], body["file"]["size_bytes"]) == (
        "received",
        "waiting_for_scan",
        len(data),
    )
    assert body["job"]["id"].isdigit()
    assert body["file"]["replaces_load_id"] is None
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
        row = admin.execute(
            "SELECT job_id, object_key, media_type, uploaded_by IS NOT NULL FROM intake.file WHERE id = %s",
            (body["file"]["id"],),
        ).fetchone()
    assert row is not None
    assert (str(row[0]), row[2], row[3]) == (body["job"]["id"], "text/csv", True)
    assert [path.read_bytes() for path in stored_objects(root, workspace)] == [data]
    assert str(row[1]).startswith(f"{workspace}/files/")
    assert "KPI" not in str(row[1])
    assert (
        client.get(f"/v1/workspaces/{workspace}/files/{body['file']['id']}", headers=headers).status_code
        == 200
    )


def test_a_retry_with_a_new_boundary_answers_as_the_first_and_runs_once(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    data = unique_csv()
    first = post(client, workspace, headers, data, {"key": "retry-1"})
    again = post(client, workspace, headers, data, {"key": "retry-1"})
    assert (first.status_code, again.status_code) == (202, 202)
    assert again.json() == first.json()
    assert again.headers["Idempotent-Replayed"] == "true"
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
    assert len(stored_objects(root, workspace)) == 1


def test_the_same_key_with_another_file_or_name_is_the_key_reused_problem(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    assert post(client, workspace, headers, unique_csv(), {"key": "k-2"}).status_code == 202
    other = post(client, workspace, headers, unique_csv(), {"key": "k-2"})
    renamed = post(client, workspace, headers, unique_csv(), {"key": "k-2", "name": "Other.csv"})
    assert [other.status_code, renamed.status_code] == [422, 422]
    assert other.json()["type"] == "/problems/idempotency-key-reused"
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
    assert len(stored_objects(root, workspace)) == 1


def test_a_file_already_received_is_409_with_the_earlier_file_and_its_load(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    data = unique_csv()
    first = post(client, workspace, headers, data).json()["file"]
    again = post(client, workspace, headers, data, {"name": "Copy.csv"})
    problem = again.json()
    assert (again.status_code, problem["type"]) == (409, "/problems/duplicate-file")
    assert problem["existing"]["file_id"] == first["id"]
    assert problem["existing"]["name"] == first["name"]
    assert problem["existing"]["load_id"] is None
    assert problem["existing"]["loaded_at"]
    assert again.headers["content-type"].startswith("application/problem+json")
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
        load = uuid7()
        admin.execute(
            "INSERT INTO intake.load (id, workspace_id, file_id, source_id, state, finished_at) "
            "SELECT %s, workspace_id, id, source_id, 'loaded', '2026-11-17T03:12:00Z' FROM intake.file "
            "WHERE id = %s",
            (load, first["id"]),
        )
    later = post(client, workspace, headers, data).json()["existing"]
    assert (later["load_id"], later["loaded_at"][:19]) == (str(load), "2026-11-17T03:12:00")
    assert len(stored_objects(root, workspace)) == 1


def test_the_same_content_in_another_workspace_is_not_a_duplicate(
    client: TestClient, database: Database
) -> None:
    data = unique_csv()
    first, head_first = fresh(database)
    second, head_second = fresh(database)
    assert post(client, first, head_first, data).status_code == 202
    assert post(client, second, head_second, data).status_code == 202


# The upload route against a real database: received, queued, audited, retried and duplicate files.
