from uuid import UUID, uuid4

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import enqueue, enqueue_platform, kind_name, new_workspace
from cellscribe.tests.integration.migration_tools import add_chain

pytestmark = pytest.mark.integration

CALLS = {
    "set_job_step": "SELECT core.set_job_step(:id, 'w', :t, 'reading')",
    "release_job": "SELECT core.release_job(:id, 'w', :t)",
    "heartbeat_job": "SELECT core.heartbeat_job(:id, 'w', :t)",
    "finish_job": "SELECT core.finish_job(:id, 'w', :t, true, NULL)",
}
SNAPSHOT = "SELECT to_jsonb(j) FROM core.job j WHERE id = %s"
LOCK = (
    "UPDATE core.job SET locked_by = 'w', lock_token = %s, locked_at = now() - interval '5 seconds', "
    "attempts = 1 WHERE id = %s"
)
SCHEDULER = As(login="cs_scheduler")


def _locked(database: Database, job: int) -> UUID:
    token = uuid4()
    with database.admin() as admin:
        admin.execute(LOCK, (token, job))
    return token


def _snapshot(database: Database, job: int) -> object:
    with database.admin() as admin:
        row = admin.execute(SNAPSHOT, (job,)).fetchone()
    assert row is not None
    return row[0]


@pytest.mark.parametrize("function", list(CALLS))
def test_a_tenant_cannot_change_another_workspaces_job(database: Database, function: str) -> None:
    a, b = new_workspace(database), new_workspace(database)
    job = enqueue(database, b, kind_name())
    token = _locked(database, job)
    before = _snapshot(database, job)
    result = scalar(database, CALLS[function], {"id": job, "t": token}, As(workspace=a))
    assert result in (False, None)
    assert _snapshot(database, job) == before


@pytest.mark.parametrize("function", list(CALLS))
def test_a_tenant_cannot_touch_a_platform_job(database: Database, function: str) -> None:
    a = new_workspace(database)
    job = enqueue_platform(database, kind_name())
    token = _locked(database, job)
    before = _snapshot(database, job)
    result = scalar(database, CALLS[function], {"id": job, "t": token}, As(workspace=a))
    assert result in (False, None)
    assert _snapshot(database, job) == before


@pytest.mark.parametrize("function", list(CALLS))
def test_the_scheduler_without_a_workspace_cannot_touch_a_workspace_job(
    database: Database, function: str
) -> None:
    job = enqueue(database, new_workspace(database), kind_name())
    token = _locked(database, job)
    before = _snapshot(database, job)
    assert scalar(database, CALLS[function], {"id": job, "t": token}, SCHEDULER) in (False, None)
    assert _snapshot(database, job) == before


@pytest.mark.parametrize("function", list(CALLS))
def test_a_job_is_still_reachable_from_its_own_workspace(database: Database, function: str) -> None:
    a = new_workspace(database)
    job = enqueue(database, a, kind_name())
    token = _locked(database, job)
    before = _snapshot(database, job)
    assert scalar(database, CALLS[function], {"id": job, "t": token}, As(workspace=a)) is True
    assert _snapshot(database, job) != before


@pytest.mark.parametrize("function", list(CALLS))
def test_a_platform_job_is_reachable_with_no_workspace_set(database: Database, function: str) -> None:
    job = enqueue_platform(database, kind_name())
    token = _locked(database, job)
    before = _snapshot(database, job)
    assert scalar(database, CALLS[function], {"id": job, "t": token}, SCHEDULER) is True
    assert _snapshot(database, job) != before


def _support_setup(database: Database) -> tuple[UUID, UUID]:
    with database.admin() as admin:
        workspace = add_chain(admin).workspace
        helper = seed.user(admin)
        seed.mark_support(admin, helper)
        admin.execute(
            "INSERT INTO core.support_grant (id, workspace_id, grantee_id, granted_by, reason, starts_at, "
            "ends_at) VALUES (%s, %s, %s, %s, 'support ticket 4821', now() - interval '1 hour', "
            "now() + interval '1 hour')",
            (uuid7(), workspace, helper, seed.user(admin)),
        )
    return workspace, helper


def test_support_reads_mail_columns_but_not_the_masked_text(database: Database) -> None:
    workspace, helper = _support_setup(database)
    who = As(login="cs_support", workspace=workspace, user=helper)
    found = run(database, "SELECT id, subject, received_at FROM intake.mail_message", who=who)
    assert isinstance(found, list)
    assert len(found) == 1
    assert refusal(run(database, "SELECT body_masked FROM intake.mail_message", who=who)) == "42501"
    assert refusal(run(database, "SELECT * FROM intake.mail_message", who=who)) == "42501"


def test_support_still_sees_no_mail_of_another_workspace(database: Database) -> None:
    workspace, helper = _support_setup(database)
    other = new_workspace(database)
    who = As(login="cs_support", workspace=other, user=helper)
    assert run(database, "SELECT id FROM intake.mail_message", who=who) == []
    assert workspace != other


# Job functions act only inside the caller's workspace, and support reads no masked mail text.
