from collections.abc import Iterator
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.manager import operations
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.manager_ops_tools import add_email, add_report, add_schedule
from cellscribe.tests.integration.manager_tools import (
    Scene,
    add_run,
    manager_client,
    new_scene,
    yesterday,
)

pytestmark = pytest.mark.integration
TYPES = [
    "kpi_report",
    "analysis_request",
    "complaint",
    "alarm_notice",
    "change_completed",
    "management_request",
    "unknown",
]


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from manager_client(database)


def busy_scene(database: Database) -> Scene:
    scene = new_scene(database)
    with database.admin() as admin:
        add_email(admin, scene.workspace, "complaint", "on_its_own")
        add_email(admin, scene.workspace, "complaint", "after_approval")
        add_email(admin, scene.workspace, "alarm_notice")
        schedule = add_schedule(admin, scene.workspace)
        add_report(admin, scene.workspace, schedule, "Daily KPI report", timedelta(minutes=5))
        add_report(admin, scene.workspace, schedule, "Late KPI report", timedelta(minutes=25))
        add_report(admin, scene.workspace, schedule, "Failed KPI report", None)
        add_run(admin, scene.workspace, yesterday(), 92)
    return scene


def test_the_operations_count_emails_replies_reports_and_data_health_for_the_default_period(
    client: TestClient, database: Database
) -> None:
    scene = busy_scene(database)
    found = client.get(scene.url("operations"), headers=scene.manager)
    body = found.json()
    assert found.status_code == 200, found.text
    assert (body["period"], body["days_in_period"], body["to"]) == ("14d", 14, yesterday().isoformat())
    assert body["from"] == (yesterday() - timedelta(days=13)).isoformat()
    emails = body["emails"]["value"]
    assert [each["email_type"] for each in emails["by_type"]] == TYPES
    counts = {each["email_type"]: each for each in emails["by_type"]}
    assert (emails["total"], counts["complaint"]["count"], counts["alarm_notice"]["count"]) == (3, 2, 1)
    assert (counts["complaint"]["sent_on_its_own"], counts["complaint"]["approved_then_sent"]) == (1, 1)
    assert counts["kpi_report"]["count"] == 0
    assert body["replies"]["value"] == {
        "total": 2,
        "sent_on_its_own": 1,
        "approved_then_sent": 1,
        "waiting": 0,
    }
    reports = body["reports"]["value"]
    assert (reports["total"], reports["on_time"], reports["late"], reports["not_delivered"]) == (3, 1, 1, 1)
    assert [each["title"] for each in reports["late_reports"]] == ["Late KPI report"]
    scores = body["data_health"]["value"]
    assert (len(scores), scores[-1]["score"], scores[0]["score"]) == (14, 92, None)
    assert scores[0]["missing_reason"]["text"] == "No data arrived"
    assert (body["days_with_data"], body["partial"], body["stale"]) == (1, None, None)
    assert [body[each]["status"] for each in ("emails", "replies", "reports", "data_health")] == ["ok"] * 4


def test_the_period_sets_the_window_and_an_unknown_period_is_refused(
    client: TestClient, database: Database
) -> None:
    scene = busy_scene(database)
    week = client.get(scene.url("operations?period=7d"), headers=scene.manager).json()
    month = client.get(scene.url("operations?period=30d"), headers=scene.manager).json()
    assert (week["days_in_period"], len(week["data_health"]["value"])) == (7, 7)
    assert (month["days_in_period"], len(month["data_health"]["value"])) == (30, 30)
    assert client.get(scene.url("operations?period=1y"), headers=scene.manager).status_code == 422


def test_the_operations_need_the_manager_capability_and_never_count_another_workspace(
    client: TestClient, database: Database
) -> None:
    scene, empty = busy_scene(database), new_scene(database)
    assert client.get(scene.url("operations"), headers=scene.engineer).status_code == 403
    assert client.get(scene.url("operations"), headers=empty.manager).status_code == 404
    body = client.get(empty.url("operations"), headers=empty.manager).json()
    assert (body["emails"]["value"]["total"], body["reports"]["value"]["total"]) == (0, 0)
    assert (body["replies"]["value"]["total"], body["days_with_data"]) == (0, 0)


def test_a_part_that_fails_comes_back_unavailable_with_its_trace_id_and_the_rest_answer(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    scene = busy_scene(database)

    async def broken(*_: object) -> None:
        raise RuntimeError("down")

    monkeypatch.setattr(operations, "reports_read", broken)
    body = client.get(scene.url("operations"), headers=scene.manager).json()
    assert (body["reports"]["status"], body["reports"]["value"]) == ("unavailable", None)
    assert isinstance(body["reports"]["trace_id"], str)
    assert (body["emails"]["status"], body["emails"]["trace_id"]) == ("ok", None)
    assert body["emails"]["value"]["total"] == 3


# H3's operations over a real database: counts, periods, capability and isolation answers, a failed part.
