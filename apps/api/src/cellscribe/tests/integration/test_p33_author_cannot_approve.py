from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from cellscribe.integrations.mail.fake import FakeSender
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.delivery_tools import Setup, analyse, prepare, services, with_storage
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.p33_approval_http_tools import another_admin, approve, propose
from cellscribe.tests.integration.sources_tools import KEY

pytestmark = pytest.mark.integration
Rig = tuple[Setup, TestClient]


@pytest.fixture(scope="module")
def rig(database: Database, tmp_path_factory: pytest.TempPathFactory) -> Iterator[Rig]:
    root: Path = tmp_path_factory.mktemp("p33")
    setup = prepare(database)
    analyse(database, setup, services(root, FakeSender()))
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as client:
        with_storage(client, root)
        yield setup, client


def status_of(database: Database, change: dict[str, object]) -> str:
    approval = change["approval"]
    assert isinstance(approval, dict)
    return str(one(database, "SELECT status FROM workflow.approval WHERE id = %s", (approval["id"],))[0][0])


def test_p33_the_author_of_a_list_change_is_refused_with_author_cannot_approve(
    rig: Rig, database: Database
) -> None:
    setup, client = rig
    change = propose(client, setup, "P33 refused")
    refused = approve(client, setup.base, change, setup.admin)
    assert refused.status_code == 403
    assert refused.json()["type"] == "/problems/author-cannot-approve"
    assert status_of(database, change) == "pending"


def test_p33_another_workspace_admin_may_approve_the_same_change(rig: Rig, database: Database) -> None:
    setup, client = rig
    change = propose(client, setup, "P33 approved")
    assert approve(client, setup.base, change, setup.admin).status_code == 403
    other = another_admin(database, setup.scene.workspace)
    done = approve(client, setup.base, change, other)
    assert done.status_code == 200, done.text
    assert status_of(database, change) == "decided"


def test_p33_the_refusal_is_listed_as_withheld_under_waiting_for_others(rig: Rig) -> None:
    setup, client = rig
    propose(client, setup, "P33 listed")
    shown = client.get(f"{setup.base}/approvals", params={"view": "waiting_for_others"}, headers=setup.admin)
    assert shown.status_code == 200, shown.text
    rows = [each for each in shown.json()["data"] if each["subject_type"] == "recipient_list_change"]
    assert rows
    assert all("author_cannot_approve" in [w["code"] for w in each["withheld_actions"]] for each in rows)


# P33 over HTTP: a list change's author is refused by decideApproval and another admin approves it.
