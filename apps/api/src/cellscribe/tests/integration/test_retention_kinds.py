import asyncio
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.core.jobs import upkeep_kinds
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, scalar
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import (
    SCHEDULER,
    change_job,
    enqueue,
    enqueue_platform,
    kind_name,
    new_workspace,
    registry_with,
    work_once,
)
from cellscribe.tests.integration.samples import Row, sample_row
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

OLD = "2026-01-01T00:00:00+00:00"
LATER = "2099-01-01T00:00:00+00:00"


def _row(admin: Admin, table: str, workspace: UUID, **values: str) -> None:
    found = sample_row(admin, table, workspace)
    seed_row(admin, Row(table, {**found.values, **values}))


def _count(admin: Admin, query: str, workspace: UUID) -> object:
    row = admin.execute(query, (workspace,)).fetchone()
    return row[0] if row else None


RATE_ROW = (
    "INSERT INTO core.rate_limit (bucket, window_start, count) VALUES (%s, now() - interval '2 days', 1)"
)


def _seed_prunable(database: Database, workspace: UUID) -> None:
    with database.admin() as admin:
        for key, created in (("old-key", OLD), ("new-key", LATER)):
            _row(admin, "core.idempotency", workspace, key=key, created_at=created)
            _row(admin, "delivery.notification", workspace, id=str(uuid7()), created_at=created)
        admin.execute(RATE_ROW, (f"test:{workspace}",))


def test_prune_removes_only_expired_jobs_keys_counters_and_notifications(database: Database) -> None:
    workspace, kind = new_workspace(database), kind_name()
    old_job, open_job = enqueue(database, workspace, kind), enqueue(database, workspace, kind)
    change_job(database, old_job, "old")
    _seed_prunable(database, workspace)
    enqueue_platform(database, "prune")
    assert asyncio.run(
        work_once(database, registry_with("prune", upkeep_kinds.prune, "platform"), "platform")
    )
    with database.admin() as admin:
        jobs = admin.execute("SELECT id FROM core.job WHERE kind = %s", (kind,)).fetchall()
        keys = admin.execute(
            "SELECT key FROM core.idempotency WHERE workspace_id = %s", (workspace,)
        ).fetchall()
        notes = _count(admin, "SELECT count(*) FROM delivery.notification WHERE workspace_id = %s", workspace)
        counters = admin.execute("SELECT 1 FROM core.rate_limit WHERE bucket = %s", (f"test:{workspace}",))
        event = admin.execute("SELECT 1 FROM audit.platform_event WHERE action = 'retention.pruned'")
        assert (jobs, keys, notes) == ([(open_job,)], [("new-key",)], 1)
        assert counters.fetchall() == []
        assert event.fetchall() != []


def test_purge_clears_old_model_text_and_removes_old_rejected_rows(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        for created in (OLD, LATER):
            _row(
                admin,
                "ai.model_call",
                workspace,
                id=str(uuid7()),
                prompt_text="p",
                output_text="o",
                created_at=created,
            )
            _row(admin, "intake.reject", workspace, created_at=created)
    enqueue_platform(database, "purge")
    assert asyncio.run(
        work_once(database, registry_with("purge", upkeep_kinds.purge, "platform"), "platform")
    )
    with database.admin() as admin:
        texts = admin.execute(
            "SELECT prompt_text, output_text, text_removed_at IS NOT NULL FROM ai.model_call "
            "WHERE workspace_id = %s ORDER BY created_at",
            (workspace,),
        ).fetchall()
        rejects = _count(admin, "SELECT count(*) FROM intake.reject WHERE workspace_id = %s", workspace)
    assert texts == [(None, None, True), ("p", "o", False)]
    assert rejects == 1


def test_purge_leaves_the_rows_of_a_held_workspace(database: Database) -> None:
    held, free = new_workspace(database), new_workspace(database)
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.workspace SET settings = settings || '{\"retention_hold\": true}' WHERE id = %s",
            (held,),
        )
        for workspace in (held, free):
            _row(admin, "ai.model_call", workspace, id=str(uuid7()), prompt_text="p", created_at=OLD)
            _row(admin, "intake.reject", workspace, created_at=OLD)
    for purge in ("core.purge_model_call_text", "intake.purge_rejects"):
        found = scalar(database, f"SELECT {purge}()", who=SCHEDULER)
        assert isinstance(found, int)
        assert found >= 1
    with database.admin() as admin:
        texts = "SELECT count(*) FROM ai.model_call WHERE workspace_id = %s AND prompt_text IS NOT NULL"
        rejects = "SELECT count(*) FROM intake.reject WHERE workspace_id = %s"
        assert (_count(admin, texts, held), _count(admin, rejects, held)) == (1, 1)
        assert (_count(admin, texts, free), _count(admin, rejects, free)) == (0, 0)


def test_the_prunes_and_purges_are_for_the_scheduler_only(database: Database) -> None:
    workspace = new_workspace(database)
    for name in (*upkeep_kinds.PRUNES, *upkeep_kinds.PURGES):
        assert refusal(scalar(database, f"SELECT {name}()", who=As(workspace=workspace))) == "42501"
        assert isinstance(scalar(database, f"SELECT {name}()", who=SCHEDULER), int)


def test_an_organisation_email_is_marked_once_by_the_platform(database: Database) -> None:
    with database.admin() as admin:
        organisation = seed.organisation(admin)
    record = "SELECT delivery.record_org_outbound(:o, 'M1', 'first@example.com', 'Welcome', NULL)"
    mark = "SELECT delivery.mark_org_outbound(:i, :sent, 'provider-1', :code)"
    outbound = scalar(database, record, {"o": organisation}, SCHEDULER)
    params = {"i": outbound, "sent": False, "code": "Mailbox <full> of Acme"}
    assert refusal(scalar(database, mark, params, As())) == "42501"
    assert scalar(database, mark, params, SCHEDULER) is True
    assert scalar(database, mark, {**params, "sent": True}, SCHEDULER) is False
    with database.admin() as admin:
        state = admin.execute("SELECT state, last_error FROM delivery.outbound WHERE id = %s", (outbound,))
        assert state.fetchone() == ("failed", "failed")
        events = admin.execute(
            "SELECT action FROM audit.org_event WHERE organisation_id = %s AND target = %s",
            (organisation, f"outbound:{outbound}"),
        ).fetchall()
    assert events == [("outbound.queued",), ("outbound.failed",)]


# B99 and the prune and purge kinds: expired rows go, fresh rows stay, only the scheduler runs them.
