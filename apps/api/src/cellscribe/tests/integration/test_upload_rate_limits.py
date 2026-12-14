from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.intake.upload.limits import UploadLimits
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.upload_tools import post, storage_app, uploader

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[TestClient]:
    app = storage_app(database, tmp_path_factory.mktemp("rate"))
    app.state.upload_limits = UploadLimits(member_limit=2, workspace_limit=3)
    with TestClient(app, raise_server_exceptions=False) as found:
        yield found


def test_a_member_over_the_hourly_limit_is_answered_429_with_retry_after(
    client: TestClient, database: Database
) -> None:
    workspace = new_workspace(database)
    headers = uploader(database, workspace)
    codes = [post(client, workspace, headers, f"a,b\n{n},2\n".encode()).status_code for n in range(3)]
    assert codes == [202, 202, 429]
    refused = post(client, workspace, headers, b"a,b\n9,9\n")
    assert refused.headers["Retry-After"].isdigit()
    assert refused.headers["content-type"].startswith("application/problem+json")


def test_the_workspace_limit_holds_across_members(client: TestClient, database: Database) -> None:
    workspace = new_workspace(database)
    first, second = uploader(database, workspace), uploader(database, workspace)
    codes = [
        post(client, workspace, who, f"c,d\n{n},2\n".encode()).status_code
        for n, who in enumerate((first, first, second, second))
    ]
    assert codes == [202, 202, 202, 429]


# Upload rate limits: per member and per workspace, answered 429 with Retry-After.
