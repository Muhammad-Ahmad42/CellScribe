from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import access_app, person
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import enqueue, kind_name
from cellscribe.tests.tokens import claims, mint, rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()
TRACE = "0123456789abcdef0123456789abcdef"
RETRY_HEADERS = {"Idempotency-Key": "press-1"}


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def member(database: Database, role: str, workspace: UUID | None = None) -> tuple[UUID, dict[str, str]]:
    with database.admin() as admin:
        home = workspace or seed.workspace(admin, seed.organisation(admin))
        user, subject, email = person(admin)
        seed.member(admin, home, user, role)
    token = mint(KEY, claims(sub=subject, email=email))
    return home, {"Authorization": f"Bearer {token}"}


def fail(database: Database, job: int) -> None:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET failed_at = now(), attempts = max_attempts, last_error = %s WHERE id = %s",
            (f"step_error trace={TRACE} error=RuntimeError", job),
        )


def test_jobs_are_listed_failed_first_with_failure_and_actions(
    client: TestClient, database: Database
) -> None:
    workspace, headers = member(database, "engineer")
    _, viewer = member(database, "viewer", workspace)
    kind = kind_name()
    waiting, failed = enqueue(database, workspace, kind), enqueue(database, workspace, kind)
    fail(database, failed)
    body = client.get(f"/v1/workspaces/{workspace}/jobs", headers=headers).json()
    assert [job["id"] for job in body["data"]] == [str(failed), str(waiting)]
    first = body["data"][0]
    assert (first["state"], first["label"], first["allowed_actions"]) == (
        "failed",
        "Background job",
        ["retry"],
    )
    assert first["failure"] == {"code": "attempts_exhausted", "trace_id": TRACE}
    assert body["data"][1]["failure"] is None
    seen = client.get(f"/v1/workspaces/{workspace}/jobs", headers=viewer).json()["data"][0]
    assert seen["allowed_actions"] == []
    assert seen["withheld_actions"][0]["code"] == "missing_capability"
    assert "last_error" not in first
    assert "kind" not in first


def test_jobs_page_by_cursor_and_filter_by_state(client: TestClient, database: Database) -> None:
    workspace, headers = member(database, "engineer")
    kind = kind_name()
    jobs = [enqueue(database, workspace, kind) for _ in range(3)]
    fail(database, jobs[2])
    url = f"/v1/workspaces/{workspace}/jobs"
    first = client.get(url, params={"limit": 2}, headers=headers).json()
    assert [job["id"] for job in first["data"]] == [str(jobs[2]), str(jobs[0])]
    rest = client.get(url, params={"limit": 2, "cursor": first["next_cursor"]}, headers=headers).json()
    assert ([job["id"] for job in rest["data"]], rest["next_cursor"]) == ([str(jobs[1])], None)
    failed = client.get(url, params={"state": "failed"}, headers=headers).json()["data"]
    assert [job["id"] for job in failed] == [str(jobs[2])]
    bad = client.get(url, params={"cursor": "bm90LWpzb24"}, headers=headers)
    assert (bad.status_code, bad.json()["errors"][0]["pointer"]) == (422, "/cursor")
    assert client.get(url, params={"limit": 201}, headers=headers).status_code == 422


def test_the_summary_counts_the_workspaces_jobs(client: TestClient, database: Database) -> None:
    workspace, headers = member(database, "viewer")
    kind = kind_name()
    enqueue(database, workspace, kind)
    fail(database, enqueue(database, workspace, kind))
    body = client.get(f"/v1/workspaces/{workspace}/jobs/summary", headers=headers).json()
    assert (body["running"], body["waiting"], body["failed"], body["files_in_progress"]) == (0, 1, 1, [])
    assert body["oldest_waiting_at"] is not None


def test_a_retry_puts_a_failed_job_back_once_audited(client: TestClient, database: Database) -> None:
    workspace, headers = member(database, "engineer")
    job = enqueue(database, workspace, kind_name())
    url = f"/v1/workspaces/{workspace}/jobs/{job}/retry"
    early = client.post(url, headers={**headers, **RETRY_HEADERS})
    assert (early.status_code, early.json()["type"]) == (409, "/problems/job-not-failed")
    fail(database, job)
    assert client.post(url, headers=headers).status_code == 422
    accepted = client.post(url, headers={**headers, **RETRY_HEADERS})
    assert accepted.status_code == 202
    body = accepted.json()
    assert (body["job"], body["queued"]["state"], body["queued"]["attempts"]) == (
        {"id": str(job)},
        "waiting",
        0,
    )
    replayed = client.post(url, headers={**headers, **RETRY_HEADERS})
    assert (replayed.status_code, replayed.json()) == (202, body)
    assert client.post(url, headers={**headers, "Idempotency-Key": "press-2"}).status_code == 409
    with database.admin() as admin:
        audited = admin.execute(
            "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'job.retried'",
            (workspace,),
        ).fetchone()
        raised = admin.execute(
            "SELECT type FROM core.event_outbox WHERE workspace_id = %s AND resource_id = %s",
            (workspace, str(job)),
        ).fetchall()
    assert (audited, raised) == ((1,), [("job.progress",)])


def test_another_workspaces_job_is_not_found_and_retry_needs_its_capability(
    client: TestClient, database: Database
) -> None:
    home, headers = member(database, "engineer")
    elsewhere, _ = member(database, "engineer")
    _, viewer = member(database, "viewer", home)
    foreign = enqueue(database, elsewhere, kind_name())
    fail(database, foreign)
    retry = {**headers, **RETRY_HEADERS}
    assert client.post(f"/v1/workspaces/{home}/jobs/{foreign}/retry", headers=retry).status_code == 404
    assert client.post(f"/v1/workspaces/{elsewhere}/jobs/{foreign}/retry", headers=retry).status_code == 404
    listed = client.get(f"/v1/workspaces/{home}/jobs", headers=headers).json()["data"]
    assert str(foreign) not in {job["id"] for job in listed}
    big = f"/v1/workspaces/{home}/jobs/99999999999999999999/retry"
    assert client.post(big, headers=retry).status_code == 404
    denied = client.post(f"/v1/workspaces/{home}/jobs/{foreign}/retry", headers={**viewer, **RETRY_HEADERS})
    assert (denied.status_code, denied.json()["required_roles"]) == (403, ["Workspace admin", "Engineer"])


# F4's jobs API: order, failure codes, actions, paging, summary, retry rules, isolation and capabilities.
