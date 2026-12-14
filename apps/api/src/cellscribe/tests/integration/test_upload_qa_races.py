import threading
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
    return tmp_path_factory.mktemp("qa-uploads")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(storage_app(database, root), raise_server_exceptions=False) as found:
        yield found


def fresh(database: Database, role: str = "engineer") -> tuple[UUID, dict[str, str]]:
    workspace = new_workspace(database)
    return workspace, uploader(database, workspace, role)


def unique() -> bytes:
    return CSV + f"{uuid7()}\n".encode()


def url(workspace: UUID) -> str:
    return f"/v1/workspaces/{workspace}/files"


def test_upload_e3_two_parallel_uploads_of_one_file_give_one_202_and_one_stored_object(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    data = unique()
    codes: list[int] = []

    def send() -> None:
        codes.append(post(client, workspace, headers, data).status_code)

    threads = [threading.Thread(target=send) for _ in range(4)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert sorted(codes) == [202, 409, 409, 409]
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
    assert len(stored_objects(root, workspace)) == 1


def test_upload_e3_two_parallel_retries_with_one_key_give_one_job(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    data = unique()
    codes: list[int] = []

    def send() -> None:
        codes.append(post(client, workspace, headers, data, {"key": "qa-par"}).status_code)

    threads = [threading.Thread(target=send) for _ in range(4)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert set(codes) <= {202, 409}
    assert 202 in codes
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
    assert len(stored_objects(root, workspace)) == 1


def test_upload_e3_the_audit_event_has_the_hash_and_size_but_not_the_name(
    client: TestClient, database: Database
) -> None:
    workspace, headers = fresh(database)
    data = unique()
    reply = post(client, workspace, headers, data, {"name": "Secret_Name.csv"})
    assert reply.status_code == 202
    with database.admin() as admin:
        row = admin.execute(
            "SELECT detail::text, actor, target FROM audit.event "
            "WHERE workspace_id = %s AND action = 'file.uploaded'",
            (workspace,),
        ).fetchone()
    assert row is not None
    detail, target = str(row[0]), str(row[2])
    assert "Secret_Name" not in detail
    assert str(len(data)) in detail
    assert reply.json()["file"]["id"] in target


def test_upload_e3_the_file_lands_in_the_workspaces_one_upload_source(
    client: TestClient, database: Database
) -> None:
    workspace, headers = fresh(database)
    for _ in range(2):
        assert post(client, workspace, headers, unique()).status_code == 202
    with database.admin() as admin:
        row = admin.execute(
            "SELECT count(DISTINCT f.source_id), count(DISTINCT s.id) FROM intake.file f "
            "JOIN intake.source s ON s.workspace_id = f.workspace_id AND s.kind = 'upload' "
            "WHERE f.workspace_id = %s",
            (workspace,),
        ).fetchone()
    assert row is not None
    assert tuple(row) == (1, 1)


# QA checks of the upload route under parallel requests and the audit and source rows it writes.
