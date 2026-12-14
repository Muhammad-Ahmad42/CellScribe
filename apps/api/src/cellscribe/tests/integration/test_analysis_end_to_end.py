import json
from collections.abc import Iterator
from pathlib import Path
from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis import service
from cellscribe.modules.intake.upload.limits import UploadLimits
from cellscribe.tests.integration.analysis_tools import in_tx, one, runs_of
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.hook_tools import Edge, hook_app
from cellscribe.tests.integration.intake_flow_tools import headers_workspace, run_worker
from cellscribe.tests.integration.norm_tools import csv_of, days_ago, text_day
from cellscribe.tests.integration.quarantine_tools import KEY
from cellscribe.tests.integration.upload_tools import post as upload

pytestmark = pytest.mark.integration
CELLS = [f"NR_{number}" for number in range(6)]
BAD = CELLS[:3]
TARGET = days_ago(1)
HISTORY_DAYS = range(22, 1, -1)
POWER_RULE = {
    "all": [
        {"kpi": "cell_availability", "op": "lt", "value": 90},
        {"kpi": "rrc_setup_sr", "op": "lt", "vs_normal": -10},
    ],
    "cause": "site_power_loss",
}
SIGNATURE = (
    "INSERT INTO analysis.fault_signature (id, workspace_id, family, code, name, rule) "
    "VALUES (%s, %s, 'power', 'cell_down', 'Cell down', %s)"
)


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("analysis-flow")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    app = hook_app(database, KEY, root, Edge())
    app.state.upload_limits = UploadLimits(member_limit=1000, workspace_limit=1000)
    with TestClient(app, raise_server_exceptions=False) as found:
        yield found


def line(age: int, cell: str, bad: bool) -> str:
    jitter = ((CELLS.index(cell) * 7 + age) % 5) * 0.1
    values = (
        ("40.0", "60.0", "60", "100", "5")
        if bad
        else (f"{99.5 + jitter:.1f}", f"{98.5 + jitter:.1f}", "98", "100", f"{40 + jitter:.1f}")
    )
    return ",".join([text_day(days_ago(age)), cell, *values])


def park(database: Database, workspace: UUID) -> None:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET run_after = now() + interval '1 day' WHERE workspace_id = %s "
            "AND kind = 'analyse' AND done_at IS NULL",
            (workspace,),
        )


def drain(database: Database, root: Path, workspace: UUID, hold_analysis: bool) -> None:
    for _ in range(60):
        if not run_worker(database, root, workspace):
            return
        if hold_analysis:
            park(database, workspace)
    raise AssertionError("the queue did not settle")


@pytest.fixture(scope="module")
def day(client: TestClient, database: Database, root: Path) -> tuple[UUID, dict[str, str]]:
    workspace, headers = headers_workspace(database)
    history = csv_of(*(line(age, cell, False) for age in HISTORY_DAYS for cell in CELLS))
    assert upload(client, workspace, headers, history, {"name": "KPI_history.csv"}).status_code == 202
    drain(database, root, workspace, True)
    target = csv_of(*(line(1, cell, cell in BAD) for cell in CELLS))
    assert upload(client, workspace, headers, target, {"name": "KPI_target.csv"}).status_code == 202
    in_tx(database, workspace, service.ensure_catalogue)
    with database.admin() as admin:
        admin.execute(SIGNATURE, (uuid7(), workspace, json.dumps(POWER_RULE)))
    drain(database, root, workspace, False)
    return workspace, headers


def get(client: TestClient, workspace: UUID, headers: dict[str, str], path: str) -> dict[str, Any]:
    answer = client.get(f"/v1/workspaces/{workspace}{path}", headers=headers)
    assert answer.status_code == 200, answer.text
    body: dict[str, Any] = answer.json()
    return body


def test_e6_a_loaded_day_is_analysed_and_its_issues_are_listed(
    client: TestClient, database: Database, day: tuple[UUID, dict[str, str]]
) -> None:
    workspace, headers = day
    done = [row for row in runs_of(database, workspace) if row[1] == TARGET]
    assert [(row[2], row[3]) for row in done] == [("done", "day")]
    page = get(client, workspace, headers, f"/issues?day={TARGET}")
    assert page["run_id"] == str(done[0][0])
    assert {row["cell_name"] for row in page["data"]} == set(BAD)
    assert page["counts"]["all"] == len(page["data"]) > 0
    assert all(row["value"] is not None for row in page["data"])


def test_d4_an_issue_has_causes_a_signature_line_and_evidence_that_points_at_the_load(
    client: TestClient, database: Database, day: tuple[UUID, dict[str, str]]
) -> None:
    workspace, headers = day
    rows = get(client, workspace, headers, f"/issues?day={TARGET}&limit=200")["data"]
    issues = [get(client, workspace, headers, f"/issues/{row['id']}") for row in rows]
    assert all(each["causes"] for each in issues)
    fired = [
        each
        for each in issues
        if each["signature"] is not None and all(c["met"] for c in each["signature"]["conditions"])
    ]
    assert {each["cell"]["name"] for each in fired} == set(BAD)
    for each in fired:
        assert not each["causes"][0]["line"].startswith("Likely")
        assert each["causes"][0]["signature_id"] == each["signature"]["id"]
        assert each["signature"]["fired_cells_today"] == len(BAD)
    sourced = [item for each in issues for item in each["evidence"]]
    assert sourced
    names = {
        row[0] for row in one(database, "SELECT name FROM intake.file WHERE workspace_id = %s", (workspace,))
    }
    for item in sourced:
        for source in item["sources"]:
            assert source["file"] in names
            assert source["first_row"] >= 1


# End-to-end test of a loaded day: upload, load, hand-over, run, then the issue list and one issue's detail.
