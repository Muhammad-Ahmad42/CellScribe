from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.approval_tools import Desk, new_client, new_desk
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import headers_for

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


@pytest.fixture(scope="module")
def desk(database: Database) -> Desk:
    return new_desk(database)


def test_approvers_need_if_match_and_one_version_and_refuse_people_who_cannot_decide(
    client: TestClient, database: Database, desk: Desk
) -> None:
    admin, _ = headers_for(database, desk.scene.workspace, "workspace_admin")
    url = f"{desk.base}/approvers"
    read = client.get(url, headers=admin)
    assert read.status_code == 200
    assert read.headers["etag"] == '"1"'
    form = {"rows": [{"subject_type": "note", "user_ids": [str(desk.manager_id)]}], "complaint_assignees": []}
    bare = client.put(url, json=form, headers={**admin, "Idempotency-Key": "a1"})
    assert bare.status_code == 428
    saved = client.put(url, json=form, headers={**admin, "Idempotency-Key": "a2", "If-Match": '"1"'})
    assert saved.status_code == 200, saved.text
    assert saved.json()["version"] == 2
    assert saved.headers["etag"] == '"2"'
    stale = client.put(url, json=form, headers={**admin, "Idempotency-Key": "a3", "If-Match": '"1"'})
    assert stale.status_code == 412
    engineer = one(
        database,
        "SELECT user_id FROM core.membership WHERE workspace_id = %s AND role = 'engineer'",
        (desk.scene.workspace,),
    )[0][0]
    bad = {"rows": [{"subject_type": "note", "user_ids": [str(engineer)]}], "complaint_assignees": []}
    refused = client.put(url, json=bad, headers={**admin, "Idempotency-Key": "a4", "If-Match": '"2"'})
    assert refused.status_code == 422
    assert refused.json()["errors"][0]["pointer"] == "/rows/0/user_ids/0"
    names = client.get(f"{url}/candidates", params={"subject_type": "note"}, headers=admin).json()["data"]
    assert any(each["role_label"] == "Manager" for each in names)


def test_label_a_cause_is_added_and_a_rejection_names_the_right_cause(
    client: TestClient, database: Database, desk: Desk
) -> None:
    issue = one(
        database, "SELECT issue_id FROM ai.note WHERE workspace_id = %s LIMIT 1", (desk.scene.workspace,)
    )[0][0]
    cause = "x2_link_fault"
    with database.admin() as admin:
        for rank, code in ((1, cause), (2, "missing_neighbour")):
            admin.execute(
                "INSERT INTO analysis.cause (id, workspace_id, issue_id, rank, family, code, probability) "
                "VALUES (%s, %s, %s, %s, 'transport', %s, 0.5)",
                (uuid7(), desk.scene.workspace, issue, rank, code),
            )
    url = f"{desk.base}/issues/{issue}/labels"
    accepted = client.post(
        url,
        json={"cause_code": cause, "verdict": "accepted"},
        headers={**desk.manager, "Idempotency-Key": "l1"},
    )
    assert accepted.status_code == 201, accepted.text
    assert accepted.json()["by_you"] is True
    lone = client.post(
        url,
        json={"cause_code": cause, "verdict": "rejected"},
        headers={**desk.manager, "Idempotency-Key": "l2"},
    )
    assert lone.status_code == 422
    assert lone.json()["errors"][0]["pointer"] == "/right_cause_code"
    unknown = client.post(
        url,
        json={"cause_code": "no_such_cause", "verdict": "accepted"},
        headers={**desk.manager, "Idempotency-Key": "l3"},
    )
    assert unknown.status_code == 422
    rows = one(database, "SELECT count(*) FROM ai.label WHERE issue_id = %s", (issue,))
    assert rows[0][0] == 1


# Approvers (428, version, 412, the 422 on who may decide) and cause labels (201, the right-cause 422).
