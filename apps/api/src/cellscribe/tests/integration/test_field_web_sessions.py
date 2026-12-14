import io
from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from cellscribe.tests.integration import device_tools as tools
from cellscribe.tests.integration import field_web_tools as web
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from web.web_client(database)


def seeded(client: TestClient, database: Database, where: str = "points") -> tuple[web.Space, UUID, str]:
    space = web.new_space(database)
    visit = web.planned_visit(client, space, space.engineer)
    return space, web.seed_session(database, space, UUID(visit), where), visit


def test_field_web_a_session_reads_with_points_results_and_counts(
    client: TestClient, database: Database
) -> None:
    space, session_id, visit = seeded(client, database)
    shown = client.get(space.path(f"sessions/{session_id}"), headers=space.planner)
    body = shown.json()
    assert (shown.status_code, body["visit"]["id"], body["where"]) == (200, visit, "points")
    assert (body["upload"]["samples_received"], body["upload"]["results_received"]) == (5, 1)
    assert (body["upload"]["state"], body["device"]["model"], body["allowed_actions"]) == (
        "complete",
        "Pixel 8",
        ["export"],
    )
    assert body["points"][0]["serving"]["cell"]["name"] == "NR_0412_1"
    assert (body["results"][0]["test"], body["results"][0]["value"], body["results"][0]["unit"]) == (
        "download",
        96.4,
        "Mbps",
    )
    assert (body["route"], body["validation"]) == (None, None)


def test_field_web_a_route_session_pages_its_readings_and_serves_its_track(
    client: TestClient, database: Database
) -> None:
    space, session_id, _ = seeded(client, database, "route")
    first = client.get(space.path(f"sessions/{session_id}/samples?limit=2"), headers=space.planner).json()
    assert (len(first["data"]), first["total"], first["next_cursor"] is not None) == (2, 5, True)
    rest = client.get(
        space.path(f"sessions/{session_id}/samples?limit=10&cursor={first['next_cursor']}"),
        headers=space.planner,
    ).json()
    assert (len(rest["data"]), rest["next_cursor"]) == (3, None)
    assert rest["data"][0]["serving"]["rsrp_dbm"] == -90
    track = client.get(space.path(f"sessions/{session_id}/track"), headers=space.planner).json()
    assert (track["sample_count"], track["line"]["type"], len(track["times"])) == (5, "LineString", 5)
    assert track["distance_m"] > 400
    bad = client.get(space.path(f"sessions/{session_id}/samples?cursor=nonsense"), headers=space.planner)
    assert (bad.status_code, bad.json()["errors"][0]["pointer"]) == (422, "/cursor")
    shown = client.get(space.path(f"sessions/{session_id}"), headers=space.planner).json()
    assert shown["route"]["sample_count"] == 5


def test_field_web_a_session_at_points_has_no_track(client: TestClient, database: Database) -> None:
    space, session_id, _ = seeded(client, database)
    assert client.get(space.path(f"sessions/{session_id}/track"), headers=space.planner).status_code == 404


def test_field_web_export_gives_three_sheets_and_writes_an_audit_event(
    client: TestClient, database: Database
) -> None:
    space, session_id, _ = seeded(client, database)
    sent = client.get(space.path(f"sessions/{session_id}/export?format=xlsx"), headers=space.planner)
    assert sent.status_code == 200
    assert "cellscribe-session-site-0412-" in sent.headers["content-disposition"]
    book = load_workbook(io.BytesIO(sent.content))
    assert book.sheetnames == ["Points and results", "Samples", "About"]
    assert book["Samples"].max_row == 6
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s AND action = 'field_session.exported'",
            (space.workspace,),
        ).fetchall()
    assert len(rows) == 1
    assert client.get(space.path(f"sessions/{session_id}/export"), headers=space.planner).status_code == 422


def test_field_web_a_field_engineer_reads_only_their_own_and_cannot_export(
    client: TestClient, database: Database
) -> None:
    space, session_id, _ = seeded(client, database)
    own = client.get(space.path(f"sessions/{session_id}"), headers=space.engineer_headers)
    assert (own.status_code, own.json()["allowed_actions"], own.json()["withheld_actions"][0]["code"]) == (
        200,
        [],
        "missing_capability",
    )
    _, other = tools.field_person(database, space.workspace)
    assert client.get(space.path(f"sessions/{session_id}"), headers=other).status_code == 403
    assert client.get(space.path(f"sessions/{session_id}/samples"), headers=other).status_code == 403
    export = client.get(
        space.path(f"sessions/{session_id}/export?format=xlsx"), headers=space.engineer_headers
    )
    assert export.status_code == 403


def test_field_web_another_workspace_and_the_flag_hide_sessions(
    client: TestClient, database: Database
) -> None:
    space, session_id, _ = seeded(client, database)
    other = web.new_space(database)
    for tail in ("", "/samples", "/track", "/export?format=xlsx"):
        found = client.get(other.path(f"sessions/{session_id}{tail}"), headers=other.planner)
        assert found.status_code == 404, tail
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.feature_flag SET enabled = false WHERE workspace_id = %s AND name = 'field'",
            (space.workspace,),
        )
    assert client.get(space.path(f"sessions/{session_id}"), headers=space.planner).status_code == 404


# The field web session routes against a real database: read, readings, track, export, access and tenancy.
