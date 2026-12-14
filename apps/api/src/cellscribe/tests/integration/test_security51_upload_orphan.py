from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.idempotency import repository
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
    return tmp_path_factory.mktemp("security51-orphan")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(storage_app(database, root), raise_server_exceptions=False) as found:
        yield found


def test_upload_e3_failed_answer_store_leaves_no_object_behind(
    client: TestClient, database: Database, root: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    workspace = new_workspace(database)
    headers = uploader(database, workspace)

    async def broken(*_args: object, **_kwargs: object) -> None:
        raise RuntimeError("the answer could not be stored")

    monkeypatch.setattr(repository, "store", broken)
    reply = post(client, workspace, headers, CSV)
    assert reply.status_code >= 500
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)
    assert stored_objects(root, workspace) == []


# Security finding 5.1: an upload whose late step fails must not leave an unreferenced object.
