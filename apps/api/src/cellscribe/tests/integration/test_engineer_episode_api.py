from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.engineer_tools import add_values, engineer_client, open_stage, url
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.results_tools import DAY, Stage, add_group, add_issue, add_run

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from engineer_client(database)


@pytest.fixture
def stage(database: Database) -> Iterator[Stage]:
    with database.admin() as admin:
        yield open_stage(database, admin)


def episode(stage: Stage) -> UUID:
    run = add_run(stage)
    group = add_group(stage, run, "Transport drop", "critical", 3)
    for at in range(3):
        add_issue(stage, run, stage.cells[at], rank=at + 1, impact=300 - at * 10, group=group)
        add_values(stage, stage.cells[at], [80.0, 78.0, 52.0])
    stage.admin.execute(
        "UPDATE analysis.episode_group SET cause_code = 'x2_link_fault' WHERE id = %s", (group,)
    )
    return group


def test_an_episode_reads_with_its_kpis_impact_and_run(client: TestClient, stage: Stage) -> None:
    group = episode(stage)
    response = client.get(url(stage, f"/episodes/{group}"), headers=stage.headers)
    body = response.json()
    assert response.status_code == 200, response.text
    assert (body["id"], body["severity"], body["cell_count"], body["site_count"]) == (
        str(group),
        "critical",
        3,
        3,
    )
    assert body["started_on"] == DAY.isoformat()
    assert body["ended_on"] is None
    assert [each["code"] for each in body["kpis"]] == ["pscell_sr"]
    assert body["kpis"][0]["cell_count"] == 3
    assert body["impact"] == [{"kpi_code": "pscell_sr", "count": 360, "unit": "failed"}]
    assert body["cause"]["code"] == "x2_link_fault"
    assert body["cause"]["confidence_pct"] == 82
    assert body["cause_state"] == "named"
    assert body["run"]["state"] == "done"
    assert body["run"]["day"] == DAY.isoformat()


def test_an_episode_series_runs_across_its_cells(client: TestClient, stage: Stage) -> None:
    group = episode(stage)
    response = client.get(url(stage, f"/episodes/{group}/series"), headers=stage.headers)
    body = response.json()
    assert response.status_code == 200, response.text
    assert body["kpi"]["code"] == "pscell_sr"
    assert body["cell_count"] == 3
    assert len(body["points"]) == 14
    assert [each["value"] for each in body["points"][-3:]] == [80.0, 78.0, 52.0]
    assert body["points"][0]["value"] is None
    assert body["points"][0]["missing_reason"]["code"] == "blank"
    assert body["normal"] == {"median": 80.0, "low": 70.0, "high": 90.0}
    bad = client.get(url(stage, f"/episodes/{group}/series?kpi=x2_sr"), headers=stage.headers)
    assert bad.status_code == 422
    assert bad.json()["errors"][0]["pointer"] == "/kpi"


def test_an_episodes_cells_page_by_impact(client: TestClient, stage: Stage) -> None:
    group = episode(stage)
    path = url(stage, f"/episodes/{group}/cells")
    first = client.get(path + "?limit=2", headers=stage.headers).json()
    assert first["total"] == 3
    assert [each["cell"]["name"] for each in first["data"]] == ["NR_0", "NR_1"]
    assert first["data"][0]["impact_count"] == 120
    assert first["withheld_actions"] == []
    rest = client.get(path + f"?limit=2&cursor={first['next_cursor']}", headers=stage.headers).json()
    assert [each["cell"]["name"] for each in rest["data"]] == ["NR_2"]
    assert rest["next_cursor"] is None


def test_an_episode_refuses_the_wrong_caller_and_other_workspaces(
    client: TestClient, stage: Stage, database: Database
) -> None:
    group = episode(stage)
    care = stage.member("care_agent")
    for tail in ("", "/series", "/cells"):
        assert client.get(url(stage, f"/episodes/{group}{tail}"), headers=care).status_code == 403
        missing = url(stage, f"/episodes/019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e01{tail}")
        assert client.get(missing, headers=stage.headers).status_code == 404
    with database.admin() as admin:
        other = open_stage(database, admin)
        foreign = episode(other)
        off = open_stage(database, admin, flag=False)
        off_group = episode(off)
    for tail in ("", "/series", "/cells"):
        assert client.get(url(stage, f"/episodes/{foreign}{tail}"), headers=stage.headers).status_code == 404
    assert client.get(url(off, f"/episodes/{off_group}"), headers=off.headers).status_code == 404


# Tests of getEpisode, getEpisodeSeries and listEpisodeCells: reads, paging, refusals and other workspaces.
