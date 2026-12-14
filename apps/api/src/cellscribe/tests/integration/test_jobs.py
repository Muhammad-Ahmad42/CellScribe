from uuid import UUID, uuid4

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

ENQUEUE = "SELECT core.enqueue_job(:k, CAST('{\"id\": 1}' AS jsonb), :d, NULL)"
ENQUEUE_PLATFORM = "SELECT core.enqueue_platform_job(:k, CAST('{}' AS jsonb), :d, NULL)"
CLAIM = "SELECT * FROM core.claim_job(ARRAY[:k], :w)"
FINISH = "SELECT core.finish_job(:i, :w, :t, :ok, 'broke')"
HEARTBEAT = "SELECT core.heartbeat_job(:i, :w, :t)"
STATUS = "SELECT state, attempts FROM core.job_status(ARRAY[CAST(:i AS bigint)])"
SCHEDULER = As(login="cs_scheduler")


def _workspace(database: Database) -> UUID:
    with database.admin() as admin:
        return seed.workspace(admin, seed.organisation(admin))


def _kind() -> str:
    return f"test_{uuid4().hex[:12]}"


def _claim(database: Database, kind: str, worker: str, who: As) -> list[tuple[object, ...]]:
    found = run(database, CLAIM, {"k": kind, "w": worker}, who)
    assert isinstance(found, list)
    return found


CHANGES = {
    "max 1": "UPDATE core.job SET max_attempts = 1 WHERE id = %s",
    "max 2": "UPDATE core.job SET max_attempts = 2 WHERE id = %s",
    "due": "UPDATE core.job SET run_after = now() WHERE id = %s",
    "stale": "UPDATE core.job SET locked_at = now() - interval '2 minutes' WHERE id = %s",
}


def _set(database: Database, job: object, change: str) -> None:
    with database.admin() as admin:
        admin.execute(CHANGES[change], (job,))


def test_enqueue_takes_the_workspace_from_the_setting_and_drops_duplicates(database: Database) -> None:
    workspace, kind = _workspace(database), _kind()
    who = As(workspace=workspace)
    first = scalar(database, ENQUEUE, {"k": kind, "d": "file:abc"}, who)
    assert isinstance(first, int)
    assert scalar(database, ENQUEUE, {"k": kind, "d": "file:abc"}, who) == first
    with database.admin() as admin:
        row = admin.execute(
            "SELECT workspace_id, dedupe_key, max_attempts FROM core.job WHERE id = %s", (first,)
        ).fetchone()
    assert row == (workspace, f"{workspace}:file:abc", 5)
    assert refusal(scalar(database, ENQUEUE, {"k": kind, "d": None})) == "CS400"


def test_a_send_job_allows_three_attempts(database: Database) -> None:
    workspace = _workspace(database)
    job = scalar(database, ENQUEUE, {"k": "send", "d": f"send:{uuid4()}"}, As(workspace=workspace))
    with database.admin() as admin:
        row = admin.execute("SELECT max_attempts FROM core.job WHERE id = %s", (job,)).fetchone()
    assert row == (3,)


def test_the_application_has_no_grant_on_the_job_table(database: Database) -> None:
    workspace = _workspace(database)
    who = As(workspace=workspace)
    assert refusal(run(database, "SELECT count(*) FROM core.job", who=who)) == "42501"
    insert = "INSERT INTO core.job (kind, payload) VALUES ('x', '{}')"
    assert refusal(run(database, insert, who=who)) == "42501"


def test_one_claim_wins_and_only_the_lock_holder_finishes(database: Database) -> None:
    workspace, kind = _workspace(database), _kind()
    own = As(workspace=workspace)
    job = scalar(database, ENQUEUE, {"k": kind, "d": None}, own)
    [claimed] = _claim(database, kind, "worker-1", As())
    assert claimed[0] == job
    assert claimed[3] == workspace
    assert _claim(database, kind, "worker-2", As()) == []
    token = claimed[4]
    wrong = {"i": job, "w": "worker-1", "t": uuid4(), "ok": True}
    assert scalar(database, FINISH, wrong, own) is False
    assert scalar(database, FINISH, {**wrong, "w": "worker-2", "t": token}, own) is False
    assert scalar(database, HEARTBEAT, {"i": job, "w": "worker-1", "t": token}, own) is True
    assert scalar(database, FINISH, {**wrong, "t": token}, own) is True
    assert scalar(database, FINISH, {**wrong, "t": token}, own) is False
    assert run(database, STATUS, {"i": job}, own) == [("done", 1)]


def test_a_failure_backs_off_then_dead_letters(database: Database) -> None:
    workspace, kind = _workspace(database), _kind()
    who = As(workspace=workspace)
    job = scalar(database, ENQUEUE, {"k": kind, "d": None}, who)
    _set(database, job, "max 2")
    [first] = _claim(database, kind, "w", As())
    assert scalar(database, FINISH, {"i": job, "w": "w", "t": first[4], "ok": False}, who) is True
    assert _claim(database, kind, "w", As()) == []
    assert run(database, STATUS, {"i": job}, who) == [("waiting", 1)]
    _set(database, job, "due")
    [second] = _claim(database, kind, "w", As())
    assert scalar(database, FINISH, {"i": job, "w": "w", "t": second[4], "ok": False}, who) is True
    assert run(database, STATUS, {"i": job}, who) == [("failed", 2)]


def test_the_sweep_dead_letters_an_expired_last_attempt(database: Database) -> None:
    workspace, kind = _workspace(database), _kind()
    job = scalar(database, ENQUEUE, {"k": kind, "d": None}, As(workspace=workspace))
    _set(database, job, "max 1")
    [claimed] = _claim(database, kind, "w", As())
    _set(database, job, "stale")
    assert refusal(scalar(database, "SELECT core.sweep_jobs()")) == "42501"
    swept = scalar(database, "SELECT core.sweep_jobs()", who=SCHEDULER)
    assert isinstance(swept, int)
    assert swept >= 1
    assert scalar(database, HEARTBEAT, {"i": job, "w": "w", "t": claimed[4]}) is False
    assert run(database, STATUS, {"i": job}, As(workspace=workspace)) == [("failed", 1)]


def test_an_expired_lock_is_claimed_again_with_a_new_token(database: Database) -> None:
    workspace, kind = _workspace(database), _kind()
    job = scalar(database, ENQUEUE, {"k": kind, "d": None}, As(workspace=workspace))
    [first] = _claim(database, kind, "w1", As())
    _set(database, job, "stale")
    [second] = _claim(database, kind, "w2", As())
    assert second[4] != first[4]
    assert scalar(database, FINISH, {"i": job, "w": "w1", "t": first[4], "ok": True}) is False


def test_platform_jobs_belong_to_the_scheduler_only(database: Database) -> None:
    workspace, kind = _workspace(database), _kind()
    params = {"k": kind, "d": "tick:1"}
    assert refusal(scalar(database, ENQUEUE_PLATFORM, params, As(workspace=workspace))) == "42501"
    job = scalar(database, ENQUEUE_PLATFORM, params, SCHEDULER)
    assert scalar(database, ENQUEUE_PLATFORM, params, SCHEDULER) == job
    assert _claim(database, kind, "app", As()) == []
    [claimed] = _claim(database, kind, "scheduler", SCHEDULER)
    assert (claimed[0], claimed[3]) == (job, None)
    scalar(database, ENQUEUE, {"k": kind, "d": None}, As(workspace=workspace))
    assert _claim(database, kind, "scheduler", SCHEDULER) == []


def test_job_status_shows_the_current_workspace_only(database: Database) -> None:
    home, elsewhere, kind = _workspace(database), _workspace(database), _kind()
    job = scalar(database, ENQUEUE, {"k": kind, "d": None}, As(workspace=home))
    assert run(database, STATUS, {"i": job}, As(workspace=home)) == [("waiting", 0)]
    assert run(database, STATUS, {"i": job}, As(workspace=elsewhere)) == []
    assert run(database, STATUS, {"i": job}) == []


def test_platform_fan_out_lists_workspaces_for_the_scheduler_only(database: Database) -> None:
    workspace = _workspace(database)
    query = "SELECT count(*) FROM core.workspace_ids_for_platform() AS w WHERE w = :w"
    assert scalar(database, query, {"w": workspace}, SCHEDULER) == 1
    assert refusal(scalar(database, query, {"w": workspace}, As(workspace=workspace))) == "42501"


# The job queue: enqueue and dedupe, one claim, lock tokens, backoff, dead-letter, sweep, platform jobs.
