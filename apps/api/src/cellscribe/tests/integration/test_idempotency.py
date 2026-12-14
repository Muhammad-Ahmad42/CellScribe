import asyncio
from uuid import UUID

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.access_app import person
from cellscribe.tests.integration.event_tools import serving, stream_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import enqueue, kind_name, new_workspace
from cellscribe.tests.tokens import claims, mint, rsa_key

pytestmark = pytest.mark.integration

KEY = rsa_key()


def engineer(database: Database, workspace: UUID) -> dict[str, str]:
    with database.admin() as admin:
        user, subject, email = person(admin)
        seed.member(admin, workspace, user, "engineer")
    return {"Authorization": f"Bearer {mint(KEY, claims(sub=subject, email=email))}"}


def failed_job(database: Database, workspace: UUID) -> int:
    job = enqueue(database, workspace, kind_name())
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET failed_at = now(), attempts = max_attempts, last_error = 'step_error' "
            "WHERE id = %s",
            (job,),
        )
    return job


def retries(database: Database, workspace: UUID) -> int:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'job.retried'",
            (workspace,),
        ).fetchone()
    return int(str(row[0])) if row else -1


def url(workspace: UUID, job: int) -> str:
    return f"/v1/workspaces/{workspace}/jobs/{job}/retry"


def test_a_repeat_replays_the_first_answer_and_another_request_is_refused(database: Database) -> None:
    workspace = new_workspace(database)
    headers = {**engineer(database, workspace), "Idempotency-Key": "press-1"}
    job, other = failed_job(database, workspace), failed_job(database, workspace)

    async def scenario() -> None:
        async with serving(stream_app(database, KEY)) as client:
            first = await client.post(url(workspace, job), headers=headers)
            again = await client.post(url(workspace, job), headers=headers)
            assert (first.status_code, again.status_code) == (202, 202)
            assert again.json() == first.json()
            assert again.headers["idempotent-replayed"] == "true"
            assert "idempotent-replayed" not in first.headers
            reused = await client.post(url(workspace, other), headers=headers)
            assert (reused.status_code, reused.json()["type"]) == (422, "/problems/idempotency-key-reused")

    asyncio.run(scenario())
    assert retries(database, workspace) == 1


def test_two_requests_at_once_with_one_key_have_one_effect_and_one_answer(database: Database) -> None:
    workspace = new_workspace(database)
    headers = {**engineer(database, workspace), "Idempotency-Key": "press-together"}
    job = failed_job(database, workspace)

    async def scenario() -> None:
        async with serving(stream_app(database, KEY)) as client:
            answers = await asyncio.gather(
                *(client.post(url(workspace, job), headers=headers) for _ in range(2))
            )
            assert [answer.status_code for answer in answers] == [202, 202]
            assert answers[0].json() == answers[1].json()
            replayed = sorted(answer.headers.get("idempotent-replayed", "") for answer in answers)
            assert replayed == ["", "true"]

    asyncio.run(scenario())
    assert retries(database, workspace) == 1


def test_keys_belong_to_one_person_in_one_workspace(database: Database) -> None:
    home, elsewhere = new_workspace(database), new_workspace(database)
    first, second = engineer(database, home), engineer(database, home)
    outsider = engineer(database, elsewhere)
    jobs = [failed_job(database, home), failed_job(database, home), failed_job(database, elsewhere)]
    key = {"Idempotency-Key": "shared-key"}

    async def scenario() -> None:
        async with serving(stream_app(database, KEY)) as client:
            one = await client.post(url(home, jobs[0]), headers={**first, **key})
            two = await client.post(url(home, jobs[1]), headers={**second, **key})
            three = await client.post(url(elsewhere, jobs[2]), headers={**outsider, **key})
            assert [found.status_code for found in (one, two, three)] == [202, 202, 202]
            assert [found.json()["job"]["id"] for found in (one, two, three)] == [str(job) for job in jobs]

    asyncio.run(scenario())
    assert (retries(database, home), retries(database, elsewhere)) == (2, 1)
    with database.admin() as admin:
        stored = admin.execute(
            "SELECT count(*), count(DISTINCT user_id) FROM core.idempotency WHERE key = 'shared-key'"
        ).fetchone()
    assert stored == (3, 3)


# Idempotency on the retry route: replay, a reused key refused, one effect for concurrent repeats, key scope.
