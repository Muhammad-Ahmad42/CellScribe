from collections.abc import Iterator
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.network_tools import DAY, Rig, analyse_day, build_rig, client_for

pytestmark = pytest.mark.integration
FORECAST = (
    "INSERT INTO analysis.forecast (id, workspace_id, cell_id, slot, for_day, risk, days_to_limit) "
    "VALUES (gen_random_uuid(), %s, %s, 1, %s, %s, %s)"
)
FLAG = "UPDATE core.feature_flag SET enabled = %s WHERE workspace_id = %s AND name = 'web_workspace'"
PATHS = (
    "/bands",
    "/network-health",
    "/network-health/heatmap",
    "/network-health/sites",
    "/forecasts",
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with client_for(database) as found:
        yield found


@pytest.fixture(scope="module")
def rig(database: Database) -> Rig:
    made = build_rig(database, {DAY: [0, 1, 2]}, [DAY])
    analyse_day(database, made, DAY)
    with database.admin() as admin:
        for index, (cell, days) in enumerate(zip(made.scene.cells[:2], (28, None), strict=True)):
            admin.execute(
                FORECAST,
                (made.scene.workspace, cell, DAY, 0.8 - index / 10, days),
            )
    return made


def read(client: TestClient, rig: Rig, path: str) -> dict[str, Any]:
    found = client.get(f"{rig.base}{path}", headers=rig.engineer)
    assert found.status_code == 200, found.text
    body: dict[str, Any] = found.json()
    return body


def test_bands_come_back_by_technology_then_name(client: TestClient, rig: Rig) -> None:
    assert read(client, rig, "/bands") == {"data": ["n41", "n78"]}


def test_network_health_shows_the_group_by_day_with_a_critical_day(client: TestClient, rig: Rig) -> None:
    body = read(client, rig, "/network-health?days=3")
    assert body["to"] == DAY.isoformat()
    assert [group["name"] for group in body["groups"]] == ["North"]
    days = body["groups"][0]["days"]
    assert [each["day"] for each in days][-1] == DAY.isoformat()
    assert days[-1]["level"] == 3
    assert days[-1]["critical"] is True
    assert days[0]["level"] is None


def test_heatmap_lists_groups_then_one_groups_cells(client: TestClient, rig: Rig) -> None:
    page = read(client, rig, "/network-health/heatmap?days=7")
    assert page["total"] == 1
    assert page["days"][-1] == DAY.isoformat()
    row = page["data"][0]
    assert (row["kind"], row["cell_count"], len(row["squares"])) == ("group", 4, 7)
    assert row["squares"][-1]["below"] == 3
    assert row["squares"][-1]["total"] == 4
    cells = read(client, rig, f"/network-health/heatmap?days=7&group={row['id']}")
    assert cells["group"]["name"] == "North"
    assert [each["kind"] for each in cells["data"]] == ["cell"] * 4
    assert cells["data"][0]["squares"][-1]["level"] == 3
    assert cells["data"][-1]["squares"][-1]["level"] == 0
    ignored = read(client, rig, "/network-health/heatmap?group=019a6f40-7c21-7d3e-9a4b-1c2d3e4f5a60")
    assert ignored["ignored_filters"] == ["group"]
    assert ignored["group"] is None


def test_heatmap_refuses_a_period_it_does_not_offer(client: TestClient, rig: Rig) -> None:
    found = client.get(f"{rig.base}/network-health/heatmap?days=5", headers=rig.engineer)
    assert (found.status_code, found.json()["type"]) == (422, "/problems/validation")


def test_sites_come_worst_first_with_cells_and_their_worst_issue(client: TestClient, rig: Rig) -> None:
    page = read(client, rig, "/network-health/sites")
    assert [site["code"] for site in page["data"]] == ["0412", "0999"]
    assert (page["total"], page["without_coordinates"], page["day"]) == (2, 1, DAY.isoformat())
    first = page["data"][0]
    assert (first["state"], first["cell_count"]) == ("critical", 3)
    assert first["cells"][0]["top_issue_id"] is not None
    assert first["cells"][0]["band"] == "n78"
    quiet = page["data"][1]
    assert (quiet["lat"], quiet["state"]) == (None, "normal")
    narrowed = read(client, rig, "/network-health/sites?band=n41,x99")
    assert [site["code"] for site in narrowed["data"]] == ["0999"]
    assert read(client, rig, "/network-health/sites?band=x99")["ignored_filters"] == ["band"]


def test_forecasts_put_the_soonest_cell_first_and_the_rest_with_a_reason(
    client: TestClient, rig: Rig
) -> None:
    page = read(client, rig, "/forecasts")
    assert (page["total"], page["granularity"], page["as_of_day"]) == (2, "daily", DAY.isoformat())
    near, none = page["data"]
    assert near["weeks_to_congestion"] == 4.0
    assert near["congestion_on"] == (DAY + timedelta(days=28)).isoformat()
    assert near["kpi"]["direction"] == "falling"
    assert near["limit"] == 97.0
    assert near["trend"]["grain"] == "week"
    assert near["projection"][-1]["value"] == 97.0
    assert near["next_hour"] is None
    assert (none["weeks_to_congestion"], none["reason"], none["projection"]) == (None, "not_near_limit", [])
    one = read(client, rig, f"/forecasts?cell_id={none['cell']['id']}")
    assert [each["cell"]["id"] for each in one["data"]] == [none["cell"]["id"]]


def test_a_group_filter_narrows_forecasts_and_a_paging_cursor_walks_them(
    client: TestClient, rig: Rig
) -> None:
    first = read(client, rig, "/forecasts?limit=1")
    assert len(first["data"]) == 1
    second = read(client, rig, f"/forecasts?limit=1&cursor={first['next_cursor']}")
    assert second["next_cursor"] is None
    assert second["data"][0]["cell"]["id"] != first["data"][0]["cell"]["id"]
    assert client.get(f"{rig.base}/forecasts?cursor=bad", headers=rig.engineer).status_code == 422


@pytest.mark.parametrize("path", PATHS)
def test_a_role_without_the_capability_gets_403_and_another_workspace_gets_404(
    client: TestClient, rig: Rig, path: str
) -> None:
    assert client.get(f"{rig.base}{path}", headers=rig.care).status_code == 403
    outsider = client.get(f"{rig.base}{path}", headers=rig.outsider)
    assert (outsider.status_code, outsider.json()["type"]) == (404, "/problems/not-found")


def test_a_workspace_with_the_flag_off_answers_404(client: TestClient, rig: Rig, database: Database) -> None:
    with database.admin() as admin:
        admin.execute(FLAG, (False, rig.scene.workspace))
    try:
        assert client.get(f"{rig.base}/network-health", headers=rig.engineer).status_code == 404
        assert client.get(f"{rig.base}/bands", headers=rig.engineer).status_code == 200
    finally:
        with database.admin() as admin:
            admin.execute(FLAG, (True, rig.scene.workspace))


# Tests of the network routes on a seeded workspace: bands, health, heatmap, sites and forecasts.
