from collections.abc import Iterator
from datetime import UTC, datetime
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import device_tools as tools
from cellscribe.tests.integration import field_web_tools as web
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.sources_tools import headers_for

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from web.web_client(database)


def audit_actions(database: Database, workspace: object, prefix: str) -> list[str]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s AND action LIKE %s ORDER BY seq",
            (workspace, f"{prefix}%"),
        ).fetchall()
    return [str(row[0]) for row in rows]


def test_field_web_a_planner_plans_lists_reads_and_assigns_a_visit(
    client: TestClient, database: Database
) -> None:
    space = web.new_space(database)
    key = uuid7().hex
    body = web.plan_body(space, None)
    made = client.post(space.path("visits"), headers=web.keyed(space.planner, key), json=body)
    shown = made.json()
    assert (made.status_code, made.headers["etag"], shown["state"]) == (201, '"1"', "not_assigned")
    assert (shown["site"]["code"], [c["name"] for c in shown["cells"]]) == (
        "0412",
        ["NR_0412_1", "NR_0412_2"],
    )
    assert (shown["tests"], shown["allowed_actions"], shown["assignee"]) == (
        ["download", "latency"],
        ["assign"],
        None,
    )
    replay = client.post(space.path("visits"), headers=web.keyed(space.planner, key), json=body)
    assert (replay.status_code, replay.json()["id"]) == (201, shown["id"])
    day = shown["day"]
    page = client.get(space.path(f"visits?day={day}"), headers=space.planner).json()
    assert (page["total"], page["counts"]["not_assigned"], page["allowed_actions"]) == (1, 1, ["plan"])
    one = client.get(space.path(f"visits/{shown['id']}"), headers=space.planner)
    assert (one.status_code, one.headers["etag"]) == (200, '"1"')
    assigned = client.patch(
        space.path(f"visits/{shown['id']}"),
        headers={**web.keyed(space.planner), "If-Match": '"1"'},
        json={"assignee_id": str(space.engineer)},
    )
    assert (assigned.status_code, assigned.json()["state"], assigned.headers["etag"]) == (
        200,
        "assigned",
        '"2"',
    )
    assert assigned.json()["allowed_actions"] == ["reassign"]
    mine = client.get(space.path(f"visits?day={day}&person={space.engineer}"), headers=space.planner).json()
    assert mine["total"] == 1
    assert audit_actions(database, space.workspace, "visit.") == ["visit.planned", "visit.assigned"]


def test_field_web_planning_and_assigning_refuse_bad_input(client: TestClient, database: Database) -> None:
    space = web.new_space(database)
    unknown = client.post(
        space.path("visits"),
        headers=web.keyed(space.planner),
        json=web.plan_body(space, None, cell_ids=[space.cells[0], 999999]),
    )
    error = unknown.json()["errors"][0]
    assert (unknown.status_code, error["pointer"], error["code"]) == (422, "/cell_ids/1", "unknown_cells")
    outsider = tools.field_person(database, space.workspace)[0]
    with database.admin() as admin:
        admin.execute("UPDATE core.membership SET role = 'viewer' WHERE user_id = %s", (outsider,))
    bad = client.post(
        space.path("visits"), headers=web.keyed(space.planner), json=web.plan_body(space, outsider)
    )
    assert (bad.status_code, bad.json()["errors"][0]["pointer"]) == (422, "/assignee_id")
    past = client.post(
        space.path("visits"),
        headers=web.keyed(space.planner),
        json=web.plan_body(space, None, due_at=datetime(2020, 1, 1, tzinfo=UTC).isoformat()),
    )
    assert (past.status_code, past.json()["errors"][0]["pointer"]) == (422, "/due_at")
    visit = web.planned_visit(client, space, None)
    path = space.path(f"visits/{visit}")
    stale = client.patch(
        path,
        headers={**web.keyed(space.planner), "If-Match": '"7"'},
        json={"assignee_id": str(space.engineer)},
    )
    assert (stale.status_code, stale.json()["type"]) == (412, "/problems/content-changed")
    missing = client.patch(path, headers=web.keyed(space.planner), json={"assignee_id": str(space.engineer)})
    assert missing.status_code == 428


def test_field_web_a_visit_with_sessions_keeps_its_engineer(client: TestClient, database: Database) -> None:
    space = web.new_space(database)
    visit = web.planned_visit(client, space, space.engineer)
    web.seed_session(database, space, UUID(visit))
    refused = client.patch(
        space.path(f"visits/{visit}"),
        headers={**web.keyed(space.planner), "If-Match": '"1"'},
        json={"assignee_id": str(space.engineer)},
    )
    assert (refused.status_code, refused.json()["type"]) == (409, "/problems/visit-has-sessions")
    shown = client.get(space.path(f"visits/{visit}"), headers=space.planner).json()
    assert (shown["state"], len(shown["sessions"]), shown["withheld_actions"][0]["code"]) == (
        "in_progress",
        1,
        "has_sessions",
    )


def test_field_web_members_and_plans_list_for_the_planner(client: TestClient, database: Database) -> None:
    space = web.new_space(database)
    members = client.get(space.path("members?role=field_engineer"), headers=space.planner).json()
    assert ([person["id"] for person in members["data"]], members["truncated"]) == (
        [str(space.engineer)],
        False,
    )
    plans = client.get(space.path("test-plans"), headers=space.planner).json()
    assert [plan["name"] for plan in plans["data"]] == ["Standard test"]


def test_field_web_capability_and_flag_gates(client: TestClient, database: Database) -> None:
    space = web.new_space(database)
    _, field_headers = tools.field_person(database, space.workspace)
    viewer, _ = headers_for(database, space.workspace, "viewer")
    assert client.get(space.path("members?role=field_engineer"), headers=field_headers).status_code == 403
    assert (
        client.post(
            space.path("visits"), headers=web.keyed(field_headers), json=web.plan_body(space, None)
        ).status_code
        == 403
    )
    assert (
        client.post(
            space.path("visits"), headers=web.keyed(viewer), json=web.plan_body(space, None)
        ).status_code
        == 403
    )
    assert client.get(space.path("visits"), headers=viewer).status_code == 200
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.feature_flag SET enabled = false WHERE workspace_id = %s AND name = 'field'",
            (space.workspace,),
        )
    assert client.get(space.path("visits"), headers=space.planner).status_code == 404
    assert client.get(space.path("test-plans"), headers=space.planner).status_code == 404


def test_field_web_another_workspace_sees_and_changes_nothing(client: TestClient, database: Database) -> None:
    space = web.new_space(database)
    visit = web.planned_visit(client, space, space.engineer)
    other = web.new_space(database)
    day = datetime.now(UTC).date()
    assert client.get(other.path(f"visits?day={day}"), headers=other.planner).json()["total"] == 0
    assert client.get(other.path(f"visits/{visit}"), headers=other.planner).status_code == 404
    stolen = client.patch(
        other.path(f"visits/{visit}"),
        headers={**web.keyed(other.planner), "If-Match": '"1"'},
        json={"assignee_id": str(other.engineer)},
    )
    assert stolen.status_code == 404
    foreign = client.post(
        other.path("visits"), headers=web.keyed(other.planner), json=web.plan_body(space, None)
    )
    assert (foreign.status_code, foreign.json()["errors"][0]["code"]) == (422, "unknown_cells")


# The field web visit routes against a real database: plan, list, read, assign, refusals, gates and tenancy.
