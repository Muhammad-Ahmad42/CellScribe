from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.approval_tools import (
    Desk,
    Who,
    approval_row,
    decide,
    listing,
    new_client,
    new_desk,
    note_state,
    pass_jobs,
)
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


@pytest.fixture(scope="module")
def desk(database: Database) -> Desk:
    return new_desk(database)


def waiting(client: TestClient, desk: Desk) -> list[dict[str, object]]:
    found = listing(client, desk)["data"]
    assert len(found) >= 3
    return list(found)


def test_approval_list_for_the_approver_shows_actions_and_the_engineer_sees_none(
    client: TestClient, desk: Desk
) -> None:
    mine = waiting(client, desk)
    assert all(each["allowed_actions"] == ["approve", "reject"] for each in mine)
    assert all(each["status"] == "pending" and each["subject_type"] == "note" for each in mine)
    other = listing(client, desk, "engineer", "waiting_for_others")["data"]
    assert len(other) == len(mine)
    assert other[0]["allowed_actions"] == []
    assert other[0]["withheld_actions"][0]["code"] == "missing_capability"
    count = client.get(f"{desk.base}/approvals/count", headers=desk.manager).json()
    assert count == {"count": len(mine)}
    assert listing(client, desk, "care")["data"] == []


def test_approval_approve_a_note_runs_through_the_note_decision_job(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = waiting(client, desk)[0]
    body = {"decision": "approved", "content_hash": item["content_hash"]}
    first = decide(client, desk, str(item["id"]), body, Who(key="same-key"))
    assert first.status_code == 200, first.text
    assert first.json()["status"] == "decided"
    assert first.json()["decision"] == "approved"
    again = decide(client, desk, str(item["id"]), body, Who(key="same-key"))
    assert again.headers["Idempotent-Replayed"] == "true"
    late = decide(client, desk, str(item["id"]), body)
    assert late.status_code == 409
    assert late.json()["type"] == "/problems/approval-already-decided"
    jobs = one(
        database,
        "SELECT count(*) FROM core.job WHERE kind = 'note_decision' AND payload->>'approval_id' = %s",
        (str(item["id"]),),
    )
    assert jobs[0][0] == 1
    pass_jobs(database)
    assert note_state(database, str(item["id"])) == "approved"
    assert approval_row(database, str(item["id"]))[:2] == ("decided", "approved")


def test_approval_reject_needs_a_reason_and_stores_it(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = waiting(client, desk)[0]
    path = f"{item['id']}"
    hashed = item["content_hash"]
    bare = decide(
        client, desk, path, {"decision": "rejected", "content_hash": hashed, "reason_code": "other"}
    )
    assert bare.status_code == 422
    assert bare.json()["errors"][0]["pointer"] == "/note"
    wrong = decide(
        client, desk, path, {"decision": "rejected", "content_hash": hashed, "reason_code": "files_missing"}
    )
    assert wrong.json()["errors"][0]["pointer"] == "/reason_code"
    body = {
        "decision": "rejected",
        "content_hash": hashed,
        "reason_code": "cause_wrong",
        "note": "Ring was healthy.",
    }
    done = decide(client, desk, path, body)
    assert done.status_code == 200, done.text
    assert done.json()["reason_label"] == "cause is wrong"
    assert approval_row(database, path)[:4] == ("decided", "rejected", "cause_wrong", "Ring was healthy.")
    pass_jobs(database)
    assert note_state(database, path) == "rejected"
    audited = one(
        database,
        "SELECT detail::text FROM audit.event WHERE action = 'approval.decided' AND target = %s",
        (f"approval:{path}",),
    )
    assert "Ring was healthy" not in audited[0][0]


def test_approval_a_stale_hash_is_refused_with_412_and_nothing_is_decided(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = waiting(client, desk)[0]
    stale = decide(client, desk, str(item["id"]), {"decision": "approved", "content_hash": "sha256:old"})
    assert stale.status_code == 412
    assert stale.json()["type"] == "/problems/content-changed"
    assert approval_row(database, str(item["id"]))[0] == "pending"


def test_approval_without_the_capability_answers_403_with_the_roles(client: TestClient, desk: Desk) -> None:
    item = waiting(client, desk)[0]
    body = {"decision": "approved", "content_hash": item["content_hash"]}
    refused = decide(client, desk, str(item["id"]), body, Who("engineer"))
    assert refused.status_code == 403
    assert refused.json()["type"] == "/problems/forbidden"
    assert refused.json()["required_roles"]
    hidden = decide(client, desk, str(item["id"]), body, Who("care"))
    assert hidden.status_code == 404


# Approvals through the API with real notes: the approver's list, approve and reject via the job, 412 and 403.
