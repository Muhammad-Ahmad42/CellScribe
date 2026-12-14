from collections.abc import Iterator
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.upload_tools import CSV, counts, post, storage_app, stored_objects, uploader

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("duplicates")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(storage_app(database, root), raise_server_exceptions=False) as found:
        yield found


def duplicates(database: Database, workspace: UUID) -> list[tuple[object, ...]]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT via, file_name, request_key FROM intake.duplicate WHERE workspace_id = %s "
            "ORDER BY request_key",
            (workspace,),
        ).fetchall()
    return [tuple(row) for row in rows]


def test_the_duplicate_record_survives_the_409_and_counts_once_per_key(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace = new_workspace(database)
    headers = uploader(database, workspace)
    data = CSV + f"{uuid7()}\n".encode()
    assert post(client, workspace, headers, data, {"key": "first"}).status_code == 202
    for _ in range(2):
        again = post(client, workspace, headers, data, {"key": "retry", "name": "Copy.csv"})
        assert again.status_code == 409
    assert duplicates(database, workspace) == [("upload", "Copy.csv", "retry")]
    assert post(client, workspace, headers, data, {"key": "other"}).status_code == 409
    assert [row[2] for row in duplicates(database, workspace)] == ["other", "retry"]
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
        audited = admin.execute(
            "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'file.duplicate_refused'",
            (workspace,),
        ).fetchone()
    assert audited == (2,)
    assert len(stored_objects(root, workspace)) == 1


def test_a_refusal_that_is_not_a_duplicate_records_nothing(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace = new_workspace(database)
    headers = uploader(database, workspace)
    refused = post(client, workspace, headers, b"%PDF-1.7\n", {"key": "pdf"})
    assert refused.status_code == 415
    assert duplicates(database, workspace) == []
    assert stored_objects(root, workspace) == []


# The refused-duplicate record: written after the 409, once per earlier file and key, clean-up unchanged.
