from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.engineer_tools import engineer_client, open_stage, url
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.results_tools import DAY, Stage, add_cause, add_group, add_issue, add_run

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from engineer_client(database)


@pytest.fixture
def stage(database: Database) -> Iterator[Stage]:
    with database.admin() as admin:
        yield open_stage(database, admin)


def scene(stage: Stage) -> dict[str, object]:
    run = add_run(stage)
    group = add_group(stage, run, "Transport drop", "critical", 2)
    members = [
        add_issue(stage, run, stage.cells[at], rank=at + 1, impact=300 - at * 100, group=group)
        for at in range(2)
    ]
    plain = add_issue(stage, run, stage.cells[2], rank=3, impact=400, severity="critical")
    minor = add_issue(stage, run, stage.cells[3], rank=4, impact=50, severity="minor")
    add_cause(stage, plain)
    return {"run": run, "group": group, "members": members, "plain": plain, "minor": minor}


def test_worklist_folds_an_episode_among_the_issues(client: TestClient, stage: Stage) -> None:
    found = scene(stage)
    response = client.get(url(stage, "/worklist"), headers=stage.headers)
    body = response.json()
    assert response.status_code == 200, response.text
    assert [row["kind"] for row in body["data"]] == ["episode", "issue", "issue"]
    assert [row["rank"] for row in body["data"]] == [1, 2, 3]
    episode, plain, minor = body["data"]
    assert episode["id"] == str(found["group"])
    assert episode["cell_count"] == 2
    assert episode["days"] == 1
    assert episode["kpi"]["code"] == "pscell_sr"
    assert episode["triage"]["state"] == "new"
    assert episode["impact_unit"] == "failed"
    assert plain["id"] == str(found["plain"])
    assert plain["cause_state"] == "named"
    assert plain["likely_cause"]["code"] == "x2_link_fault"
    assert plain["triage"] == {
        "issue_id": str(found["plain"]),
        "state": "new",
        "assignee": None,
        "dismiss_reason": None,
        "version": 1,
        "allowed_actions": ["assign", "watch", "dismiss"],
        "withheld_actions": [],
    }
    assert minor["cause_state"] == "none"
    assert (body["total"], body["day"], body["run_id"]) == (3, DAY.isoformat(), str(found["run"]))
    assert body["analysed_days"] == [DAY.isoformat()]
    assert body["cells_checked"] == 956
    assert body["ignored_filters"] == []
    assert body["prev_cursor"] is None


def test_worklist_filters_sorts_and_pages(client: TestClient, stage: Stage) -> None:
    scene(stage)
    path = url(stage, "/worklist")
    only = client.get(path + "?severity=minor", headers=stage.headers).json()
    assert [row["kind"] for row in only["data"]] == ["issue"]
    named = client.get(path + "?q=NR_2", headers=stage.headers).json()
    assert named["total"] == 1
    by_cell = client.get(path + "?sort=-cell", headers=stage.headers).json()
    assert [row["cell"]["name"] for row in by_cell["data"] if row["kind"] == "issue"] == ["NR_3", "NR_2"]
    ignored = client.get(path + "?band=zz&kpi=missing_kpi", headers=stage.headers).json()
    assert sorted(ignored["ignored_filters"]) == ["band", "kpi"]
    first = client.get(path + "?limit=2", headers=stage.headers).json()
    assert len(first["data"]) == 2
    assert first["next_cursor"]
    second = client.get(path + f"?limit=2&cursor={first['next_cursor']}", headers=stage.headers).json()
    assert len(second["data"]) == 1
    assert second["next_cursor"] is None
    assert second["prev_cursor"]
    bad = client.get(path + "?severity=huge", headers=stage.headers)
    assert bad.status_code == 422


def test_worklist_refusals_and_other_workspaces(client: TestClient, stage: Stage, database: Database) -> None:
    scene(stage)
    care = stage.member("care_agent")
    assert client.get(url(stage, "/worklist"), headers=care).status_code == 403
    with database.admin() as admin:
        off = open_stage(database, admin, flag=False)
        assert client.get(url(off, "/worklist"), headers=off.headers).status_code == 404
        other = open_stage(database, admin)
        assert client.get(url(other, "/worklist"), headers=stage.headers).status_code == 404
        assert client.get(url(stage, "/worklist"), headers=other.headers).status_code == 404
        mine = client.get(url(stage, "/worklist"), headers=stage.headers).json()
    assert mine["total"] == 3


def test_worklist_empty_before_any_run(client: TestClient, stage: Stage) -> None:
    body = client.get(url(stage, "/worklist"), headers=stage.headers).json()
    assert body["data"] == []
    assert body["total"] == 0
    assert body["run_id"] is None
    assert body["analysed_days"] == []
    assert body["cells_checked"] is None


def test_assignees_list_triagers_only(client: TestClient, stage: Stage) -> None:
    other = stage.member("engineer")
    viewer = stage.member("viewer")
    body = client.get(url(stage, "/assignees"), headers=other).json()
    assert len(body["data"]) == 2
    assert body["truncated"] is False
    assert client.get(url(stage, "/assignees"), headers=viewer).status_code == 403
    assert client.get(url(stage, "/assignees"), headers={}).status_code == 401


# Tests of listWorklist and listAssignees: the folded list, its filters, paging, refusals and the assignees.
