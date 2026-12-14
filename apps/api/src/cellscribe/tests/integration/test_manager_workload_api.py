from collections.abc import Iterator
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.manager_tools import (
    IssueSpec,
    Scene,
    add_approval,
    add_issue,
    add_run,
    add_waiting_note,
    assign,
    manager_client,
    new_scene,
    yesterday,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from manager_client(database)


def busy_scene(database: Database) -> Scene:
    scene = new_scene(database)
    day = yesterday()
    with database.admin() as admin:
        run = add_run(admin, scene.workspace, day)
        first = add_issue(admin, scene, IssueSpec(run, day, scene.cells[0], 1))
        second = add_issue(admin, scene, IssueSpec(run, day, scene.cells[1], 2, "major"))
        add_issue(admin, scene, IssueSpec(run, day, scene.cells[2], 3, "minor"))
        gone = add_issue(admin, scene, IssueSpec(run, day, scene.cells[2], 4, "minor", 1))
        assign(admin, scene.workspace, first, scene.engineer_id)
        assign(admin, scene.workspace, second, scene.engineer_id)
        assign(admin, scene.workspace, gone, scene.engineer_id, "dismissed")
        add_waiting_note(admin, scene.workspace, first)
        add_approval(admin, scene.workspace, timedelta(hours=2))
        add_approval(admin, scene.workspace, timedelta(minutes=40))
        add_approval(admin, scene.workspace, timedelta(hours=3), (scene.manager_id, timedelta(minutes=30)))
        add_approval(admin, scene.workspace, timedelta(hours=4), (scene.manager_id, timedelta(minutes=90)))
    return scene


def test_the_workload_counts_each_persons_issues_notes_approvals_and_waits(
    client: TestClient, database: Database
) -> None:
    scene = busy_scene(database)
    found = client.get(scene.url("workload"), headers=scene.manager)
    body = found.json()
    assert found.status_code == 200, found.text
    people = {each["person"]["id"]: each for each in body["rows"] if each["person"]}
    engineer, manager = people[str(scene.engineer_id)], people[str(scene.manager_id)]
    assert (engineer["open_issues"], engineer["notes_waiting"], engineer["approvals_waiting"]) == (2, 1, 0)
    assert engineer["longest_wait"]["kind"] == "issue"
    assert (manager["open_issues"], manager["approvals_waiting"], manager["approval_turnaround_min"]) == (
        0,
        2,
        60,
    )
    assert manager["longest_wait"]["kind"] == "approval"
    assert [each["kind"] for each in body["rows"]] == ["person", "person", "not_assigned"]
    assert body["rows"][0]["person"]["id"] == str(scene.manager_id)
    assert body["rows"][-1]["open_issues"] == 1
    totals = body["totals"]
    assert (totals["open_issues"], totals["unassigned_issues"], totals["approvals_waiting"]) == (3, 1, 2)
    assert (totals["approval_turnaround_min"], body["window_days"]) == (60, 14)
    assert totals["oldest_approval_since"] is not None


def test_the_workload_sorts_by_one_column_and_keeps_not_assigned_last(
    client: TestClient, database: Database
) -> None:
    scene = busy_scene(database)
    by_issues = client.get(scene.url("workload?sort=-open_issues"), headers=scene.manager).json()["rows"]
    assert [each["open_issues"] for each in by_issues] == [2, 0, 1]
    assert by_issues[-1]["kind"] == "not_assigned"
    by_wait = client.get(scene.url("workload?sort=longest_wait"), headers=scene.manager).json()["rows"]
    assert by_wait[0]["person"]["id"] == str(scene.engineer_id)
    assert client.get(scene.url("workload?sort=nonsense"), headers=scene.manager).status_code == 422


def test_reassign_is_withheld_from_a_manager_with_its_reason_and_roles(
    client: TestClient, database: Database
) -> None:
    scene = busy_scene(database)
    body = client.get(scene.url("workload"), headers=scene.viewer).json()
    assert body["allowed_actions"] == []
    held = body["withheld_actions"][0]
    assert (held["action"], held["code"], held["required_roles"]) == (
        "reassign",
        "missing_capability",
        ["Engineer"],
    )


def test_the_workload_needs_the_manager_capability_and_stays_inside_its_workspace(
    client: TestClient, database: Database
) -> None:
    scene, other = busy_scene(database), new_scene(database)
    assert client.get(scene.url("workload"), headers=scene.engineer).status_code == 403
    assert client.get(scene.url("workload"), headers=other.manager).status_code == 404
    empty = client.get(other.url("workload"), headers=other.manager).json()
    assert (empty["rows"], empty["totals"]["open_issues"], empty["totals"]["approval_turnaround_min"]) == (
        [],
        0,
        None,
    )


def test_a_persons_queue_lists_their_open_issues_longest_waiting_first_with_triage(
    client: TestClient, database: Database
) -> None:
    scene = busy_scene(database)
    path = f"workload/{scene.engineer_id}/queue"
    body = client.get(scene.url(path), headers=scene.manager).json()
    assert (body["total"], body["next_cursor"], body["person"]["id"]) == (2, None, str(scene.engineer_id))
    first = body["data"][0]
    assert (first["severity"], first["kpi"]["code"], first["triage"]["state"]) == (
        "critical",
        "call_drop_rate",
        "assigned",
    )
    assert first["triage"]["assignee"]["id"] == str(scene.engineer_id)
    assert [each["action"] for each in first["triage"]["withheld_actions"]] == ["assign", "watch"]
    page = client.get(scene.url(path + "?limit=1"), headers=scene.manager).json()
    assert (len(page["data"]), page["next_cursor"] is not None) == (1, True)
    rest = client.get(
        scene.url(path + f"?limit=1&cursor={page['next_cursor']}"), headers=scene.manager
    ).json()
    assert (len(rest["data"]), rest["next_cursor"]) == (1, None)
    assert rest["data"][0]["issue_id"] != page["data"][0]["issue_id"]


def test_the_unassigned_queue_and_the_refusals_of_the_queue(client: TestClient, database: Database) -> None:
    scene, other = busy_scene(database), new_scene(database)
    body = client.get(scene.url("workload/unassigned/queue"), headers=scene.manager).json()
    assert (body["total"], body["person"], body["data"][0]["triage"]["state"]) == (1, None, "new")
    assert (
        client.get(scene.url(f"workload/{other.engineer_id}/queue"), headers=scene.manager).status_code == 404
    )
    assert (
        client.get(scene.url(f"workload/{scene.engineer_id}/queue"), headers=scene.engineer).status_code
        == 403
    )
    assert client.get(scene.url("workload/someone/queue"), headers=scene.manager).status_code == 404
    assert (
        client.get(scene.url("workload/unassigned/queue?cursor=bad"), headers=scene.manager).status_code
        == 422
    )
    assert client.get(other.url("workload/unassigned/queue"), headers=scene.manager).status_code == 404


# H2's workload and queue over a real database: counts, sorting, withheld reassign, paging and refusals.
