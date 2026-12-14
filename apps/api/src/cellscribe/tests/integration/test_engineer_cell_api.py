from collections.abc import Iterator
from datetime import timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.access_app import workspace_flag
from cellscribe.tests.integration.engineer_tools import (
    add_values,
    engineer_client,
    open_stage,
    person_with,
    url,
)
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.results_tools import DAY, Stage, add_cause, add_issue, add_run

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from engineer_client(database)


@pytest.fixture
def stage(database: Database) -> Iterator[Stage]:
    with database.admin() as admin:
        yield open_stage(database, admin)


def build(stage: Stage) -> tuple[UUID, UUID]:
    admin, workspace = stage.admin, stage.workspace
    site, group = uuid7(), uuid7()
    admin.execute(
        "INSERT INTO net.site (id, workspace_id, code, lat, lon) VALUES (%s, %s, '0412', 24.7136, 46.6753)",
        (site, workspace),
    )
    admin.execute(
        "UPDATE net.cell SET site_id = %s, band = 'n78', sector = 2, pci = 226, azimuth_deg = 120 "
        "WHERE id = %s",
        (site, stage.cells[0]),
    )
    admin.execute(
        "INSERT INTO net.cell_group (id, workspace_id, kind, name) "
        "VALUES (%s, %s, 'cluster', 'North cluster')",
        (group, workspace),
    )
    admin.execute(
        "INSERT INTO net.group_member (workspace_id, group_id, cell_id) VALUES (%s, %s, %s)",
        (workspace, group, stage.cells[0]),
    )
    run, older = add_run(stage), add_run(stage, day=DAY - timedelta(days=1))
    today = add_issue(stage, run, stage.cells[0], severity="critical")
    add_cause(stage, today)
    past = add_issue(stage, older, stage.cells[0], day=DAY - timedelta(days=1), severity="minor")
    return today, past


def test_a_cell_reads_with_its_site_groups_state_and_issues(client: TestClient, stage: Stage) -> None:
    today, _ = build(stage)
    response = client.get(url(stage, f"/cells/{stage.cells[0]}"), headers=stage.headers)
    body = response.json()
    assert response.status_code == 200, response.text
    assert response.headers["ETag"] == '"1"'
    assert (body["name"], body["band"], body["sector"], body["pci"], body["azimuth_deg"]) == (
        "NR_0",
        "n78",
        2,
        226,
        120,
    )
    assert body["site"]["code"] == "0412"
    assert body["groups"][0]["name"] == "North cluster"
    assert (body["state"], body["as_of_day"], body["granularity"]) == ("critical", DAY.isoformat(), "daily")
    assert [each["id"] for each in body["open_issues"]] == [str(today)]
    quiet = client.get(url(stage, f"/cells/{stage.cells[3]}"), headers=stage.headers).json()
    assert quiet["state"] == "no_data"
    assert quiet["site"] is None


def test_a_cell_refuses_the_wrong_caller_and_other_workspaces(
    client: TestClient, stage: Stage, database: Database
) -> None:
    build(stage)
    path = url(stage, f"/cells/{stage.cells[0]}")
    assert client.get(path, headers=stage.member("field_engineer")).status_code == 403
    assert client.get(path, headers=stage.member("care_agent")).status_code == 403
    assert client.get(url(stage, "/cells/999999"), headers=stage.headers).status_code == 404
    with database.admin() as admin:
        other = open_stage(database, admin)
        off = open_stage(database, admin, flag=False)
    assert client.get(url(stage, f"/cells/{other.cells[0]}"), headers=stage.headers).status_code == 404
    assert client.get(url(off, f"/cells/{off.cells[0]}"), headers=off.headers).status_code == 404


def test_a_cells_issues_come_newest_first_with_their_verdicts(client: TestClient, stage: Stage) -> None:
    today, past = build(stage)
    _, person = person_with(stage, "engineer")
    stage.admin.execute(
        "INSERT INTO ai.label (id, workspace_id, issue_id, cause_code, verdict, labelled_by) "
        "VALUES (%s, %s, %s, 'x2_link_fault', 'accepted', %s)",
        (uuid7(), stage.workspace, today, person),
    )
    path = url(stage, f"/cells/{stage.cells[0]}/issues")
    body = client.get(path, headers=stage.headers).json()
    assert [each["id"] for each in body["data"]] == [str(today), str(past)]
    first, second = body["data"]
    assert (first["cause_state"], first["state"], first["severity"]) == ("named", "new", "critical")
    assert first["verdict"]["verdict"] == "accepted"
    assert first["verdict"]["by"]["id"] == str(person)
    assert second["cause"] is None
    assert second["verdict"] is None
    page = client.get(path + "?limit=1", headers=stage.headers).json()
    assert len(page["data"]) == 1
    assert page["next_cursor"]
    assert client.get(url(stage, "/cells/999999/issues"), headers=stage.headers).status_code == 404
    assert client.get(path, headers=stage.member("viewer")).status_code == 200
    assert client.get(path, headers=stage.member("care_agent")).status_code == 403


def test_a_cells_neighbours_carry_handover_and_findings(client: TestClient, stage: Stage) -> None:
    build(stage)
    admin, one, two, three = stage.admin, *stage.cells[1:4]
    for other, attempts, success in ((one, 500, 95.0), (two, 400, 70.0), (three, 300, 96.0)):
        admin.execute(
            "INSERT INTO net.neighbour (id, workspace_id, cell_id, neighbour_cell_id, source, "
            "handover_attempts, handover_success) VALUES (%s, %s, %s, %s, 'measured', %s, %s)",
            (uuid7(), stage.workspace, stage.cells[0], other, attempts, success),
        )
    for cell in (one, two):
        add_values(stage, cell, [90.0])
    add_issue(stage, add_run(stage, hours_ago=1), two, rank=2, severity="minor")
    path = url(stage, f"/cells/{stage.cells[0]}/neighbours")
    body = client.get(path, headers=stage.headers).json()
    assert body["day"] == DAY.isoformat()
    assert [(each["cell"]["name"], each["state"]) for each in body["data"]] == [
        ("NR_2", "minor"),
        ("NR_3", "no_data"),
        ("NR_1", "normal"),
    ]
    assert body["data"][0]["handover"] == {"value": 70.0, "normal": 95.0, "attempts": 400}
    kinds = {each["kind"]: each for each in body["findings"]}
    assert kinds["failing_handover_pair"]["cell"]["name"] == "NR_2"
    assert kinds["neighbour_outage"]["cell"]["name"] == "NR_3"
    assert client.get(url(stage, "/cells/999999/neighbours"), headers=stage.headers).status_code == 404
    assert client.get(path, headers=stage.member("care_agent")).status_code == 403


def test_a_cells_events_merge_changes_alarms_and_drops(client: TestClient, stage: Stage) -> None:
    today, _ = build(stage)
    workspace_flag(stage.admin, stage.workspace, "alarms", True)
    stage.admin.execute(
        "INSERT INTO net.config_change (id, workspace_id, cell_id, changed_at, kind, parameter, old_value, "
        "new_value) VALUES (%s, %s, %s, %s, 'parameter', 'tilt', '4', '6')",
        (uuid7(), stage.workspace, stage.cells[0], f"{DAY.isoformat()}T10:00:00+00:00"),
    )
    stage.admin.execute(
        "INSERT INTO net.alarm (id, workspace_id, cell_id, code, severity, raised_at) "
        "VALUES (%s, %s, %s, 'X2 link down', 'major', %s)",
        (uuid7(), stage.workspace, stage.cells[0], f"{DAY.isoformat()}T02:10:00+00:00"),
    )
    first = (DAY - timedelta(days=3)).isoformat()
    path = url(stage, f"/cells/{stage.cells[0]}/events?from={first}&to={DAY.isoformat()}")
    body = client.get(path, headers=stage.headers).json()
    assert [each["kind"] for each in body["data"]] == [
        "parameter_change",
        "alarm",
        "kpi_drop",
        "kpi_drop",
    ]
    assert body["data"][0]["title"] == "tilt changed"
    assert body["data"][0]["detail"] == "4 to 6"
    assert body["data"][1]["cleared_at"] is None
    assert body["data"][2]["ref"] == {"kind": "issue", "id": str(today)}
    short = client.get(path + "&limit=2", headers=stage.headers).json()
    assert len(short["data"]) == 2
    assert short["next_cursor"]
    far = url(stage, f"/cells/{stage.cells[0]}/events?from=2026-01-01&to={DAY.isoformat()}")
    assert client.get(far, headers=stage.headers).status_code == 422
    backwards = url(stage, f"/cells/{stage.cells[0]}/events?from={DAY.isoformat()}&to={first}")
    assert client.get(backwards, headers=stage.headers).status_code == 422
    assert (
        client.get(
            url(stage, "/cells/999999/events?from=2026-11-01&to=2026-11-02"), headers=stage.headers
        ).status_code
        == 404
    )


def test_the_key_kpis_read_against_their_target(client: TestClient, stage: Stage) -> None:
    stage.admin.execute(
        "UPDATE kpi.definition SET target = 99 WHERE workspace_id = %s AND slot = 1", (stage.workspace,)
    )
    add_run(stage)
    for cell in stage.cells[:2]:
        add_values(stage, cell, [98.0, 97.0, 96.0])
    body = client.get(url(stage, "/kpis/summary"), headers=stage.headers).json()
    assert body["day"] == DAY.isoformat()
    first = body["data"][0]
    assert (first["kpi_code"], first["value"], first["unit"]) == ("pscell_sr", 96.0, "%")
    assert first["comparison"] == {"kind": "target", "value": 99.0}
    assert first["severity"] == "minor"
    assert len(first["trend"]["values"]) == 14
    assert [each["kpi_code"] for each in body["data"]] == ["pscell_sr", "x2_sr"]
    assert body["data"][1]["comparison"]["kind"] == "normal"
    assert client.get(url(stage, "/kpis/summary"), headers=stage.member("care_agent")).status_code == 403


# Tests of getCell, listCellIssues, listCellNeighbours, listCellEvents and getKpiSummary.
