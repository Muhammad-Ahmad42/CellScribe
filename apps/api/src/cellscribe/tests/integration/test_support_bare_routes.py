from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from cellscribe.core.config import Settings
from cellscribe.main import create_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.sources_tools import headers_for
from cellscribe.tests.integration.test_support_grants_api import loader, post, support_person

pytestmark = pytest.mark.integration
BARE = ("events", "branding/logo")


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    app: FastAPI = create_app(Settings(environment="test", trusted_forwarders=()), loader(database))
    with TestClient(app, raise_server_exceptions=False) as found:
        yield found


def test_a_support_grant_opens_neither_the_event_stream_nor_the_other_bare_routes(
    client: TestClient, database: Database
) -> None:
    workspace = new_workspace(database)
    admin_headers, _ = headers_for(database, workspace, "workspace_admin")
    helper, helper_headers = support_person(database)
    base = f"/v1/workspaces/{workspace}"
    body = {"grantee_id": str(helper), "reason": "Check the missing cell-days", "duration_hours": 24}
    assert post(client, f"{base}/support-grants", admin_headers, body).status_code == 201
    for path in BARE:
        shown = client.get(f"{base}/{path}", headers=helper_headers)
        assert (path, shown.status_code) == (path, 404)
    assert client.get(f"{base}/bands", headers=helper_headers).status_code == 200


# B167 AD-5: a support person on an active grant is refused on every route that declares no capability for it.
