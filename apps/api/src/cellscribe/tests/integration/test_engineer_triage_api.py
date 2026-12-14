from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.engineer_tools import (
    engineer_client,
    keyed,
    open_stage,
    person_with,
    url,
)
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.results_tools import Stage, add_group, add_issue, add_run

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from engineer_client(database)


@pytest.fixture
def stage(database: Database) -> Iterator[Stage]:
    with database.admin() as admin:
        yield open_stage(database, admin)


def assign(who: object, version: str = '"1"') -> dict[str, object]:
    return {"state": "assigned", "assignee_id": str(who), "dismiss_reason": None}


def test_one_triage_is_stored_with_a_version_and_an_audit_event(client: TestClient, stage: Stage) -> None:
    issue = add_issue(stage, add_run(stage), stage.cells[0])
    _, owner = person_with(stage, "engineer")
    path = url(stage, f"/issues/{issue}")
    done = client.patch(path, headers=keyed(stage, **{"If-Match": '"1"'}), json=assign(owner))
    body = done.json()
    assert done.status_code == 200, done.text
    assert done.headers["ETag"] == '"2"'
    assert (body["state"], body["version"], body["assignee"]["id"]) == ("assigned", 2, str(owner))
    assert body["allowed_actions"] == ["assign", "watch", "dismiss"]
    stale = client.patch(path, headers=keyed(stage, **{"If-Match": '"1"'}), json=assign(owner))
    assert stale.status_code == 412
    assert client.patch(path, headers=keyed(stage), json=assign(owner)).status_code == 428
    again = client.patch(
        path,
        headers=keyed(stage, **{"If-Match": '"2"'}),
        json={"state": "watching", "assignee_id": None, "dismiss_reason": None},
    )
    assert again.json()["version"] == 3
    events = stage.admin.execute(
        "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'issue.triaged'",
        (stage.workspace,),
    ).fetchone()
    assert events == (2,)


def test_one_triage_replays_with_the_same_key(client: TestClient, stage: Stage) -> None:
    issue = add_issue(stage, add_run(stage), stage.cells[0])
    headers = keyed(stage, **{"If-Match": '"1"'})
    watch = {"state": "watching", "assignee_id": None, "dismiss_reason": None}
    first = client.patch(url(stage, f"/issues/{issue}"), headers=headers, json=watch)
    second = client.patch(url(stage, f"/issues/{issue}"), headers=headers, json=watch)
    assert second.status_code == 200
    assert second.json() == first.json()
    assert second.headers["Idempotent-Replayed"] == "true"


def test_one_triage_refuses_bad_input_and_the_wrong_caller(
    client: TestClient, stage: Stage, database: Database
) -> None:
    run = add_run(stage)
    issue = add_issue(stage, run, stage.cells[0])
    path = url(stage, f"/issues/{issue}")
    held = {"If-Match": '"1"'}
    lonely = client.patch(
        path,
        headers=keyed(stage, **held),
        json={"state": "assigned", "assignee_id": None, "dismiss_reason": None},
    )
    assert lonely.status_code == 422
    assert lonely.json()["errors"][0]["pointer"] == "/assignee_id"
    viewer = stage.member("viewer")
    refused = client.patch(path, headers={**viewer, "Idempotency-Key": "k1", **held}, json=assign(issue))
    assert refused.status_code == 403
    missing = url(stage, "/issues/019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01")
    _, owner = person_with(stage, "engineer")
    assert client.patch(missing, headers=keyed(stage, **held), json=assign(owner)).status_code == 404
    with database.admin() as admin:
        other = open_stage(database, admin)
        foreign = add_issue(other, add_run(other), other.cells[0])
    cross = client.patch(url(stage, f"/issues/{foreign}"), headers=keyed(stage, **held), json=assign(owner))
    assert cross.status_code == 404


def test_one_triage_of_a_superseded_issue_answers_409(client: TestClient, stage: Stage) -> None:
    new = add_run(stage, hours_ago=1)
    old = add_run(stage, hours_ago=6, state="superseded", superseded_by=new)
    issue = add_issue(stage, old, stage.cells[0])
    watch = {"state": "watching", "assignee_id": None, "dismiss_reason": None}
    found = client.patch(
        url(stage, f"/issues/{issue}"), headers=keyed(stage, **{"If-Match": '"1"'}), json=watch
    )
    assert found.status_code == 409
    assert found.json()["type"] == "/problems/issue-superseded"


def test_a_dismissed_issue_leaves_the_worklist(client: TestClient, stage: Stage) -> None:
    run = add_run(stage)
    gone = add_issue(stage, run, stage.cells[0], impact=200)
    stays = add_issue(stage, run, stage.cells[1], rank=2, impact=100)
    dismiss = {"state": "dismissed", "assignee_id": None, "dismiss_reason": "known_outage"}
    done = client.patch(
        url(stage, f"/issues/{gone}"), headers=keyed(stage, **{"If-Match": '"1"'}), json=dismiss
    )
    assert done.json()["dismiss_reason"] == "known_outage"
    rows = client.get(url(stage, "/worklist"), headers=stage.headers).json()["data"]
    assert [row["id"] for row in rows] == [str(stays)]


def test_the_bulk_triage_names_each_result_and_reaches_episodes(client: TestClient, stage: Stage) -> None:
    run = add_run(stage)
    group = add_group(stage, run, "Transport drop", "major", 2)
    members = [add_issue(stage, run, stage.cells[at], rank=at + 1, group=group) for at in range(2)]
    lone = add_issue(stage, run, stage.cells[2], rank=3)
    other = add_issue(stage, run, stage.cells[3], rank=4)
    _, owner = person_with(stage, "engineer")
    change = assign(owner)
    body = {
        "items": [{"issue_id": str(lone), "version": 1}, {"issue_id": str(other), "version": 9}],
        "episode_ids": [str(group)],
        "change": change,
    }
    response = client.post(url(stage, "/issues/triage"), headers=keyed(stage), json=body)
    found = response.json()
    assert response.status_code == 200, response.text
    assert (found["done"], found["failed"]) == (3, 1)
    by_issue = {each["issue_id"]: each for each in found["results"]}
    assert by_issue[str(other)]["problem"]["type"] == "/problems/content-changed"
    assert by_issue[str(members[0])]["episode_id"] == str(group)
    assert by_issue[str(lone)]["triage"]["state"] == "assigned"
    row = client.get(url(stage, "/worklist"), headers=stage.headers).json()["data"][0]
    assert row["kind"] == "episode"
    assert row["triage"]["state"] == "assigned"
    assert row["triage"]["assignee"]["id"] == str(owner)


def test_the_bulk_triage_refuses_an_empty_call_and_the_wrong_caller(client: TestClient, stage: Stage) -> None:
    empty = {"items": [], "episode_ids": [], "change": assign(stage.workspace)}
    assert client.post(url(stage, "/issues/triage"), headers=keyed(stage), json=empty).status_code == 422
    viewer = stage.member("viewer")
    refused = client.post(
        url(stage, "/issues/triage"), headers={**viewer, "Idempotency-Key": "k2"}, json=empty
    )
    assert refused.status_code == 403
    unknown = {**empty, "episode_ids": ["019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e01"]}
    _, owner = person_with(stage, "engineer")
    unknown["change"] = assign(owner)
    assert client.post(url(stage, "/issues/triage"), headers=keyed(stage), json=unknown).status_code == 404


# Tests of updateIssueTriage and triageIssues: versions, replay, audit, refusals, dismissal and episodes.
