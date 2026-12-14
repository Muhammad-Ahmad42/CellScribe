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
BAD = CELLS[:2]
TARGET = days_ago(1)
TARGET_FILE = "KPI_target.csv"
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
    return tmp_path_factory.mktemp("loaded-day-evidence")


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


def drain(database: Database, root: Path, workspace: UUID, hold_analysis: bool) -> None:
    for _ in range(60):
        if not run_worker(database, root, workspace):
            return
        if hold_analysis:
            with database.admin() as admin:
                admin.execute(
                    "UPDATE core.job SET run_after = now() + interval '1 day' WHERE workspace_id = %s "
                    "AND kind = 'analyse' AND done_at IS NULL",
                    (workspace,),
                )
    raise AssertionError("the queue did not settle")


@pytest.fixture(scope="module")
def day(client: TestClient, database: Database, root: Path) -> tuple[UUID, dict[str, str]]:
    workspace, headers = headers_workspace(database)
    history = csv_of(*(line(age, cell, False) for age in range(22, 1, -1) for cell in CELLS))
    assert upload(client, workspace, headers, history, {"name": "KPI_history.csv"}).status_code == 202
    drain(database, root, workspace, True)
    target = csv_of(*(line(1, cell, cell in BAD) for cell in CELLS))
    assert upload(client, workspace, headers, target, {"name": TARGET_FILE}).status_code == 202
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


def test_d4_b159_evidence_lines_point_at_the_file_row_of_the_cell_they_describe(
    client: TestClient, database: Database, day: tuple[UUID, dict[str, str]]
) -> None:
    workspace, headers = day
    done = [row for row in runs_of(database, workspace) if row[1] == TARGET]
    assert [row[2] for row in done] == ["done"]
    rows = get(client, workspace, headers, f"/issues?day={TARGET}&limit=200")["data"]
    assert {row["cell_name"] for row in rows} == set(BAD)
    for row in rows:
        issue = get(client, workspace, headers, f"/issues/{row['id']}")
        assert issue["evidence"], "an issue with no evidence lines"
        first = CELLS.index(issue["cell"]["name"]) + 2
        for item in issue["evidence"]:
            assert item["side"] in ("for", "against")
            assert item["text"].strip()
            for source in item["sources"]:
                assert source["file"] == TARGET_FILE
                assert source["first_row"] == first


def test_d4_b159_every_source_names_a_loaded_file_row_of_the_same_cell_and_day(
    client: TestClient, database: Database, day: tuple[UUID, dict[str, str]]
) -> None:
    workspace, headers = day
    rows = get(client, workspace, headers, f"/issues?day={TARGET}&limit=200")["data"]
    for row in rows:
        issue = get(client, workspace, headers, f"/issues/{row['id']}")
        for source in [s for item in issue["evidence"] for s in item["sources"]]:
            found = one(
                database,
                "SELECT count(*) FROM kpi.load_row lr JOIN intake.load l ON l.id = lr.load_id "
                "AND l.workspace_id = lr.workspace_id JOIN intake.file f ON f.id = l.file_id "
                "AND f.workspace_id = l.workspace_id JOIN net.cell c ON c.id = lr.cell_id "
                "AND c.workspace_id = lr.workspace_id "
                "WHERE lr.workspace_id = %s AND f.name = %s AND lr.file_row = %s AND c.name = %s "
                "AND lr.day::date = %s AND l.state = 'loaded'",
                (workspace, source["file"], source["first_row"], issue["cell"]["name"], TARGET),
            )
            assert found[0][0] >= 1


# B159: a loaded day through the real analyse job to getIssue's evidence lines and their file rows.
