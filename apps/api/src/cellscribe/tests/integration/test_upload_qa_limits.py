from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.upload_tools import counts, post, storage_app, stored_objects, uploader

pytestmark = pytest.mark.integration
LIMIT = 50_000_000


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("qa-limits")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(storage_app(database, root), raise_server_exceptions=False) as found:
        yield found


def body_of_size(size: int, seed: bytes) -> bytes:
    head = b"cell,kpi\n" + seed + b"\n"
    line = b"LON-0042,0.4\n"
    filler = (line * (size // len(line) + 1))[: size - len(head)]
    return head + filler


def test_upload_e3_a_file_of_one_byte_over_the_real_limit_is_413_and_nothing_is_kept(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace = new_workspace(database)
    headers = uploader(database, workspace)
    reply = post(client, workspace, headers, body_of_size(LIMIT + 1, b"over"))
    assert (reply.status_code, reply.json()["type"]) == (413, "/problems/file-too-large")
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)
    assert stored_objects(root, workspace) == []


def test_upload_e3_a_file_of_exactly_the_real_limit_is_accepted(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace = new_workspace(database)
    headers = uploader(database, workspace)
    reply = post(client, workspace, headers, body_of_size(LIMIT, b"exact"))
    assert reply.status_code == 202
    assert reply.json()["file"]["size_bytes"] == LIMIT
    assert len(stored_objects(root, workspace)) == 1


# QA checks of the real 50,000,000-byte limit through the route, one byte over and exactly at it.
