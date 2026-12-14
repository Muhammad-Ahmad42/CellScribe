from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.modules.field.web.proposals import point_id
from cellscribe.tests.integration import field_web_tools as web
from cellscribe.tests.integration.access_app import workspace_flag
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from web.web_client(database)


def seed_change(database: Database, space: web.Space) -> UUID:
    change = uuid7()
    with database.admin() as admin:
        workspace_flag(admin, space.workspace, "changes", True)
        admin.execute(
            "INSERT INTO workflow.change (id, workspace_id, title, kind, cell_ids, status, done_at, "
            "window_days, ticket_ref) VALUES (%s, %s, 'X2 link repaired', 'hardware', %s, 'done', now(), 3, "
            "'CR-2291')",
            (change, space.workspace, space.cells),
        )
    return change


def test_field_web_a_change_visit_keeps_its_points_and_carries_the_change_card(
    client: TestClient, database: Database
) -> None:
    space = web.new_space(database)
    change = seed_change(database, space)
    wanted = [str(point_id(change, "site")), str(point_id(change, f"cell:{space.cells[1]}"))]
    body = web.plan_body(
        space,
        space.engineer,
        kind="change",
        change_id=str(change),
        test_point_ids=wanted,
        reason="Change validation",
    )
    made = client.post(space.path("visits"), headers=web.keyed(space.planner), json=body)
    shown = made.json()
    assert (made.status_code, shown["point_count"], [p["id"] for p in shown["points"]]) == (201, 2, wanted)
    assert (shown["change"]["ticket_ref"], shown["change"]["phase"], shown["change"]["status"]) == (
        "CR-2291",
        "validation",
        "done",
    )
    assert shown["change"]["verdict"]["state"] == "waiting_for_window"
    again = client.get(space.path(f"visits/{shown['id']}"), headers=space.planner).json()
    assert again["points"] == shown["points"]


def test_field_web_a_change_visit_refuses_a_missing_change_or_a_stranger_point(
    client: TestClient, database: Database
) -> None:
    space = web.new_space(database)
    change = seed_change(database, space)
    missing = client.post(
        space.path("visits"),
        headers=web.keyed(space.planner),
        json=web.plan_body(space, None, kind="change", change_id=str(uuid7())),
    )
    assert (missing.status_code, missing.json()["errors"][0]["pointer"]) == (422, "/change_id")
    stranger = client.post(
        space.path("visits"),
        headers=web.keyed(space.planner),
        json=web.plan_body(space, None, kind="change", change_id=str(change), test_point_ids=[str(uuid7())]),
    )
    assert (stranger.status_code, stranger.json()["errors"][0]["pointer"]) == (422, "/test_point_ids/0")
    other = web.new_space(database)
    with database.admin() as admin:
        workspace_flag(admin, other.workspace, "changes", True)
    foreign = client.post(
        other.path("visits"),
        headers=web.keyed(other.planner),
        json=web.plan_body(other, None, kind="change", change_id=str(change)),
    )
    assert (foreign.status_code, foreign.json()["errors"][0]["pointer"]) == (422, "/change_id")


# The change side of planning a visit: its points, the change card it carries, and the refusals.
