from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.approval_tools import (
    Desk,
    approval_row,
    decide,
    listing,
    new_client,
    new_desk,
    note_state,
    pass_jobs,
)
from cellscribe.tests.integration.calls import scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import SCHEDULER
from cellscribe.tests.integration.sources_tools import headers_for

pytestmark = pytest.mark.integration

AUDIT = "SELECT detail->>'content_hash' FROM audit.event WHERE action = %s AND target = %s"


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


@pytest.fixture(scope="module")
def desk(database: Database) -> Desk:
    return new_desk(database)


def items(client: TestClient, desk: Desk) -> list[dict[str, object]]:
    return list(listing(client, desk)["data"])


def test_an_edit_after_the_check_gives_412_and_no_decision_then_the_audit_carries_the_hash(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = items(client, desk)[0]
    approval, hashed = str(item["id"]), str(item["content_hash"])
    with database.admin() as admin:
        admin.execute(
            "UPDATE workflow.approval SET content_hash = 'sha256:edited' WHERE id = %s", (approval,)
        )
    body = {"decision": "approved", "content_hash": hashed}
    stale = decide(client, desk, approval, body)
    assert stale.status_code == 412
    assert stale.json()["type"] == "/problems/content-changed"
    assert approval_row(database, approval)[0] == "pending"
    with database.admin() as admin:
        admin.execute("UPDATE workflow.approval SET content_hash = %s WHERE id = %s", (hashed, approval))
    assert decide(client, desk, approval, body).status_code == 200
    assert one(database, AUDIT, ("approval.decided", f"approval:{approval}"))[0][0] == hashed
    queued = one(
        database,
        "SELECT payload->>'content_hash' FROM core.job "
        "WHERE kind = 'note_decision' AND payload->>'approval_id' = %s",
        (approval,),
    )
    assert queued[0][0] == hashed


def test_an_expired_approval_cannot_be_decided_even_when_the_sweep_has_not_run(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = items(client, desk)[0]
    approval = str(item["id"])
    with database.admin() as admin:
        admin.execute(
            "UPDATE workflow.approval SET expires_at = now() - interval '1 minute' WHERE id = %s", (approval,)
        )
    body = {"decision": "approved", "content_hash": item["content_hash"]}
    late = decide(client, desk, approval, body)
    assert late.status_code == 409
    assert approval_row(database, approval)[0] == "pending"
    scalar(database, "SELECT core.enqueue_due_approval_sweeps()", {}, SCHEDULER)
    pass_jobs(database)
    assert approval_row(database, approval)[0] == "expired"
    assert one(database, AUDIT, ("approval.expired", f"approval:{approval}"))[0][0] == item["content_hash"]


def test_a_rejection_comment_never_reaches_the_label(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = items(client, desk)[0]
    approval = str(item["id"])
    body = {
        "decision": "rejected",
        "content_hash": item["content_hash"],
        "reason_code": "cause_wrong",
        "note": "Ring was healthy.",
    }
    assert decide(client, desk, approval, body).status_code == 200
    pass_jobs(database)
    assert note_state(database, approval) == "rejected"
    labels = one(database, "SELECT note FROM ai.label WHERE workspace_id = %s", (desk.scene.workspace,))
    assert labels
    assert all(row[0] is None for row in labels)


def test_a_save_keeps_the_named_approvers_of_types_it_does_not_send(
    client: TestClient, database: Database, desk: Desk
) -> None:
    admin, _ = headers_for(database, desk.scene.workspace, "workspace_admin")
    with database.admin() as owner:
        owner.execute(
            "INSERT INTO workflow.approver_assignment (id, workspace_id, subject_type, user_id, position) "
            "VALUES (%s, %s, 'recipient_list_change', %s, 1)",
            (uuid7(), desk.scene.workspace, desk.manager_id),
        )
    url = f"{desk.base}/approvers"
    version = client.get(url, headers=admin).headers["etag"]
    form = {"rows": [{"subject_type": "note", "user_ids": [str(desk.manager_id)]}], "complaint_assignees": []}
    saved = client.put(url, json=form, headers={**admin, "Idempotency-Key": "wf5", "If-Match": version})
    assert saved.status_code == 200, saved.text
    kept = one(
        database,
        "SELECT user_id FROM workflow.approver_assignment WHERE workspace_id = %s "
        "AND subject_type = 'recipient_list_change'",
        (desk.scene.workspace,),
    )
    assert [row[0] for row in kept] == [desk.manager_id]


# B167 WF-1 to WF-3, WF-5 and WF-6: the hash guard, expiry, the audit hash, kept approvers and no comment.
