from collections.abc import Iterator
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, person
from cellscribe.tests.integration.calls import As, run
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.intake_tools import Upload, add_upload, enqueue_ingest
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.tokens import claims, mint, rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()
LOAD = (
    "INSERT INTO intake.load (id, workspace_id, file_id, source_id, state, first_day, last_day, "
    "health_score) SELECT %s, f.workspace_id, f.id, f.source_id, 'loaded', '2026-11-17', '2026-11-18', 92 "
    "FROM intake.file f WHERE f.id = %s"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def engineer(database: Database, workspace: UUID) -> dict[str, str]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, "engineer")
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}


def uploaded(database: Database, root: Path) -> tuple[Upload, int, dict[str, str]]:
    workspace = new_workspace(database)
    with database.admin() as admin:
        upload = add_upload(admin, root, workspace, f"cell,kpi\n{uuid7()}\n".encode())
    job = enqueue_ingest(database, upload)
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET step = 'waiting_for_scan', locked_by = 'w', locked_at = now(), "
            "run_after = now() + interval '30 days' WHERE id = %s",
            (job,),
        )
        admin.execute(
            "UPDATE intake.file SET state = 'checking', job_id = %s WHERE id = %s", (job, upload.file_id)
        )
    return upload, job, engineer(database, workspace)


def test_get_file_shows_the_step_then_the_load(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    upload, _, headers = uploaded(database, tmp_path)
    url = f"/v1/workspaces/{upload.workspace}/files/{upload.file_id}"
    body = client.get(url, headers=headers).json()
    assert (body["state"], body["step"], body["load_id"], body["reason"]) == (
        "checking",
        "waiting_for_scan",
        None,
        None,
    )
    load = uuid7()
    with database.admin() as admin:
        admin.execute(LOAD, (load, upload.file_id))
        admin.execute("UPDATE intake.file SET state = 'loaded' WHERE id = %s", (upload.file_id,))
    body = client.get(url, headers=headers).json()
    assert (body["step"], body["load_id"], body["health_score"]) == (None, str(load), 92)
    assert body["days"] == {"first": "2026-11-17", "last": "2026-11-18"}


def test_an_infected_file_names_its_reason_and_trace(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    upload, _, headers = uploaded(database, tmp_path)
    trace = "ab" * 16
    with database.admin() as admin:
        admin.execute(
            "UPDATE intake.file SET state = 'infected', failure_code = 'malware_found', failure_trace = %s, "
            "object_key = NULL WHERE id = %s",
            (trace, upload.file_id),
        )
    body = client.get(f"/v1/workspaces/{upload.workspace}/files/{upload.file_id}", headers=headers).json()
    assert body["reason"]["code"] == "malware_found"
    assert body["reason"]["trace_id"] == trace
    assert trace in body["reason"]["text"]


def test_another_workspaces_file_is_not_found(client: TestClient, database: Database, tmp_path: Path) -> None:
    upload, _, _ = uploaded(database, tmp_path)
    outsider = engineer(database, new_workspace(database))
    answer = client.get(f"/v1/workspaces/{upload.workspace}/files/{upload.file_id}", headers=outsider)
    assert answer.status_code == 404
    _, _, own = uploaded(database, tmp_path)
    other_ws = new_workspace(database)
    answer = client.get(
        f"/v1/workspaces/{other_ws}/files/{upload.file_id}", headers=engineer(database, other_ws)
    )
    assert (answer.status_code, answer.json()["type"]) == (404, "/problems/not-found")
    assert own


def test_the_job_list_and_summary_name_the_file(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    upload, job, headers = uploaded(database, tmp_path)
    jobs = client.get(f"/v1/workspaces/{upload.workspace}/jobs", headers=headers).json()["data"]
    found = next(item for item in jobs if item["id"] == str(job))
    assert (found["label"], found["step"]) == ("Receive a file", "Scanning the file")
    assert found["file"] == {"name": f"KPI_{upload.file_id}.csv", "load_id": None}
    assert found["target"] is None
    summary = client.get(f"/v1/workspaces/{upload.workspace}/jobs/summary", headers=headers).json()
    assert [(item["name"], item["step"]) for item in summary["files_in_progress"]] == [
        (f"KPI_{upload.file_id}.csv", "Scanning the file")
    ]


def test_job_subjects_reads_only_the_current_workspace(database: Database, tmp_path: Path) -> None:
    upload, job, _ = uploaded(database, tmp_path)
    statement = "SELECT id, ids FROM core.job_subjects(ARRAY[CAST(:j AS bigint)])"
    mine = run(database, statement, {"j": job}, As(workspace=upload.workspace))
    assert mine == [(job, {"file_id": str(upload.file_id)})]
    assert run(database, statement, {"j": job}, As(workspace=new_workspace(database))) == []
    assert run(database, statement, {"j": job}, As()) == []


# getFile and F4's file resolver (B121): the step, the load, the failure, other workspaces, job_subjects.
