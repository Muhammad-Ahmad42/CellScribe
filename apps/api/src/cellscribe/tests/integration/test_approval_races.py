from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.core.zones import day_start, local_day
from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.approval_tools import (
    Desk,
    Who,
    approval_row,
    decide,
    listing,
    new_client,
    new_desk,
)
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

ZONE = "Pacific/Kiritimati"
DECIDED = (
    "INSERT INTO workflow.approval (id, workspace_id, subject_type, subject_id, content_hash, requested_at, "
    "status, decision, decided_by, decided_at) VALUES (%s, %s, 'note', %s, 'h', %s, 'decided', 'approved', "
    "%s, %s)"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


@pytest.fixture(scope="module")
def desk(database: Database) -> Desk:
    return new_desk(database)


def waiting(client: TestClient, desk: Desk) -> list[dict[str, Any]]:
    return list(listing(client, desk)["data"])


def test_two_decisions_at_once_give_one_200_and_one_409(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = waiting(client, desk)[0]
    body = {"decision": "approved", "content_hash": item["content_hash"]}

    def attempt(key: str) -> int:
        return decide(client, desk, str(item["id"]), body, Who("manager", key)).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = sorted(pool.map(attempt, [str(uuid4()), str(uuid4())]))
    assert codes == [200, 409]
    assert approval_row(database, str(item["id"]))[:2] == ("decided", "approved")
    jobs = one(
        database,
        "SELECT count(*) FROM core.job WHERE dedupe_key LIKE %s",
        (f"%note_decision:{item['id']}",),
    )
    assert jobs[0][0] == 1


def test_deciding_again_with_a_new_key_is_a_409_not_a_403(client: TestClient, desk: Desk) -> None:
    item = waiting(client, desk)[0]
    body = {"decision": "rejected", "content_hash": item["content_hash"], "reason_code": "cause_wrong"}
    assert decide(client, desk, str(item["id"]), body).status_code == 200
    again = decide(client, desk, str(item["id"]), body, Who("manager", str(uuid4())))
    assert again.status_code == 409
    assert again.json()["type"] == "/problems/approval-already-decided"


def test_p61_an_edit_that_holds_a_figure_back_refuses_approve_with_its_problem_type(
    client: TestClient, database: Database, desk: Desk
) -> None:
    item = waiting(client, desk)[0]
    note = one(database, "SELECT subject_id FROM workflow.approval WHERE id = %s", (str(item["id"]),))[0][0]
    version = one(database, "SELECT version FROM ai.note WHERE id = %s", (note,))[0][0]
    edited = client.patch(
        f"{desk.base}/notes/{note}",
        json={"text": "It fell to 42.4242% today."},
        headers={**desk.manager, "If-Match": f'"{version}"'},
    )
    assert edited.status_code == 200, edited.text
    held = next(each for each in waiting(client, desk) if each["id"] == item["id"])
    assert [each["code"] for each in held["withheld_actions"]] == ["figure_held"]
    assert held["allowed_actions"] == ["reject"]
    body = {"decision": "approved", "content_hash": held["content_hash"]}
    refused = decide(client, desk, str(item["id"]), body)
    assert refused.status_code == 403
    assert refused.json()["type"] == "/problems/figure-held"
    assert approval_row(database, str(item["id"]))[0] == "pending"


def test_a_care_agent_sees_no_note_approvals_only_their_complaint_replies(
    client: TestClient, desk: Desk
) -> None:
    for view in ("waiting_for_you", "waiting_for_others", "decided_today"):
        shown = client.get(f"{desk.base}/approvals", params={"view": view}, headers=desk.care)
        assert shown.status_code == 200, shown.text
        assert shown.json()["data"] == []
    counted = client.get(f"{desk.base}/approvals/summary", headers=desk.care)
    assert counted.status_code == 200, counted.text
    assert (counted.json()["waiting_for_you"], counted.json()["decided_today"]) == (0, 0)


def summary_count(client: TestClient, desk: Desk) -> int:
    answer = client.get(f"{desk.base}/approvals/summary", headers=desk.manager)
    assert answer.status_code == 200, answer.text
    return int(answer.json()["decided_today"])


def test_decided_today_starts_at_midnight_in_the_workspaces_zone(
    client: TestClient, database: Database, desk: Desk
) -> None:
    zone = ZoneInfo(ZONE)
    start = day_start(local_day(datetime.now(UTC), zone), zone)
    before = summary_count(client, desk)
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on) VALUES (%s, %s, %s)",
            (desk.scene.workspace, ZONE, datetime(2020, 1, 1, tzinfo=UTC).date()),
        )
        for moment in (start - timedelta(minutes=1), start + timedelta(minutes=1)):
            values = (uuid7(), desk.scene.workspace, uuid7(), moment, desk.manager_id, moment)
            admin.execute(DECIDED, values)
    assert summary_count(client, desk) == before + 1


# Approval rules over HTTP: simultaneous decisions, a second decision, a held figure, the care list, midnight.
