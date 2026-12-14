from collections.abc import Iterator
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from cellscribe.modules.manager import overview
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.manager_tools import (
    IssueSpec,
    Scene,
    add_availability,
    add_issue,
    add_run,
    manager_client,
    new_scene,
    yesterday,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from manager_client(database)


def scene_with_two_days(database: Database) -> Scene:
    scene = new_scene(database)
    day = yesterday()
    before = day - timedelta(days=1)
    with database.admin() as admin:
        add_availability(admin, scene, before, [99.0, 99.4, 99.2])
        add_availability(admin, scene, day, [98.0, 98.5, 99.0])
        add_run(admin, scene.workspace, before, 90)
        run = add_run(admin, scene.workspace, day, 92)
        add_issue(admin, scene, IssueSpec(run, day, scene.cells[0], 1))
        add_issue(admin, scene, IssueSpec(run, day, scene.cells[0], 2, slot=1))
        add_issue(admin, scene, IssueSpec(run, day, scene.cells[1], 3, "major"))
    return scene


def test_the_overview_reads_the_days_figures_with_every_part_answering(
    client: TestClient, database: Database
) -> None:
    scene = scene_with_two_days(database)
    found = client.get(scene.url("overview"), headers=scene.manager)
    body = found.json()
    assert found.status_code == 200, found.text
    assert body["day"] == yesterday().isoformat()
    assert body["days"] == [(yesterday() - timedelta(days=1)).isoformat(), yesterday().isoformat()]
    assert (body["availability"]["status"], body["issues"]["status"], body["impact"]["status"]) == ("ok",) * 3
    availability = body["availability"]["value"]
    assert (availability["value"], availability["target"], availability["below_target"]) == (98.5, 99.0, True)
    assert availability["trend"] == [99.2, 98.5]
    issues = body["issues"]["value"]
    assert (issues["critical"], issues["major"], issues["total"]) == (2, 1, 3)
    assert (issues["trend_critical"], issues["trend_major"]) == ([0, 2], [0, 1])
    impact = body["impact"]["value"]
    assert (impact["users"]["count"], impact["attempts"]["count"]) == (500, 50)
    assert impact["users"]["trend"] == [0, 500]
    assert (body["partial"], body["stale"], body["window_days"]) == (None, None, 14)


def test_an_empty_workspace_has_no_day_and_no_figures_instead_of_zeros(
    client: TestClient, database: Database
) -> None:
    scene_with_two_days(database)
    empty = new_scene(database)
    body = client.get(empty.url("overview"), headers=empty.manager).json()
    assert (body["day"], body["days"]) == (None, [])
    assert (body["issues"]["status"], body["issues"]["value"]) == ("ok", None)
    assert body["availability"]["value"] is None


def test_the_overview_needs_the_manager_capability_and_its_flag(
    client: TestClient, database: Database
) -> None:
    scene, off, other = new_scene(database), new_scene(database, flag=False), new_scene(database)
    assert client.get(scene.url("overview"), headers=scene.engineer).status_code == 403
    assert client.get(scene.url("overview"), headers=scene.viewer).status_code == 200
    assert client.get(off.url("overview"), headers=off.manager).status_code == 404
    assert client.get(scene.url("overview"), headers=other.manager).status_code == 404


def test_a_part_that_fails_comes_back_unavailable_with_its_trace_id_and_the_rest_answer(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
) -> None:
    scene = scene_with_two_days(database)

    async def broken(*_: object) -> None:
        raise RuntimeError("down")

    monkeypatch.setattr(overview, "availability_read", broken)
    body = client.get(scene.url("overview"), headers=scene.manager).json()
    assert (body["availability"]["status"], body["availability"]["value"]) == ("unavailable", None)
    assert isinstance(body["availability"]["trace_id"], str)
    assert (body["issues"]["status"], body["issues"]["trace_id"]) == ("ok", None)
    monkeypatch.setattr(overview, "figures_read", broken)
    again = client.get(scene.url("overview"), headers=scene.manager).json()
    assert [again[each]["status"] for each in ("availability", "issues", "impact")] == ["unavailable"] * 3
    assert again["issues"]["value"] is None


# H1's overview over a real database: figures, empty state, capability and flag answers, and a failed part.
