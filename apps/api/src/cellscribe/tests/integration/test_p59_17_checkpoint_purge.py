from uuid import UUID

import psycopg
import pytest
from psycopg import sql

from cellscribe.tests.integration.harness import Admin, Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import new_workspace, scratch_database
from cellscribe.tests.integration.test_intake_purge import as_login

pytestmark = pytest.mark.integration
PURGE = "SELECT core.purge_agent_checkpoints()"
HOLD = "UPDATE core.workspace SET settings = settings || '{\"retention_hold\": true}' WHERE id = %s"
TABLES = ("checkpoints", "checkpoint_blobs", "checkpoint_writes")


def add_thread(admin: Admin, workspace: UUID, thread: str, age: str) -> None:
    admin.execute(
        "INSERT INTO agent.checkpoints (thread_id, checkpoint_id, checkpoint, workspace_id, created_at) "
        "VALUES (%s, 'c1', '{}', %s, now() - %s::interval)",
        (thread, workspace, age),
    )
    admin.execute(
        "INSERT INTO agent.checkpoint_blobs (thread_id, channel, version, type, blob, workspace_id) "
        "VALUES (%s, 'facts', '1', 'msgpack', '\\x00', %s)",
        (thread, workspace),
    )
    admin.execute(
        "INSERT INTO agent.checkpoint_writes (thread_id, checkpoint_id, task_id, idx, channel, blob, "
        "workspace_id) VALUES (%s, 'c1', 't', 0, 'facts', '\\x00', %s)",
        (thread, workspace),
    )


def threads(admin: Admin, table: str) -> set[str]:
    query = sql.SQL("SELECT thread_id FROM {}").format(sql.Identifier("agent", table))
    return {str(row[0]) for row in admin.execute(query).fetchall()}


def test_the_checkpoint_purge_removes_old_rows_and_keeps_recent_and_held_threads(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "p59_17", name)
        with database.admin(name) as admin:
            plain, held = new_workspace(admin), new_workspace(admin)
            add_thread(admin, plain, "old", "15 days")
            add_thread(admin, plain, "recent", "2 days")
            add_thread(admin, held, "held-old", "40 days")
            admin.execute(HOLD, (held,))
        with as_login(database, "cs_scheduler", name) as scheduler:
            first, second = scheduler.execute(PURGE).fetchone(), scheduler.execute(PURGE).fetchone()
        assert (first, second) == ((3,), (0,))
        for login in ("cs_app", "cs_support", "cs_operator"):
            with (
                as_login(database, login, name) as other,
                pytest.raises(psycopg.errors.InsufficientPrivilege),
            ):
                other.execute(PURGE)
        with database.admin(name) as admin:
            for table in TABLES:
                assert threads(admin, table) == {"recent", "held-old"}
            events = admin.execute(
                "SELECT count(*) FROM audit.platform_event WHERE action = 'retention.purged'"
            ).fetchone()
            assert events == (1,)


def test_the_checkpoint_purge_upgrades_and_downgrades(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "p59_17", name)
        exists = "SELECT to_regprocedure('core.purge_agent_checkpoints()') IS NOT NULL"
        with database.admin(name) as admin:
            assert admin.execute(exists).fetchone() == (True,)
        rollback(database, "p59_16", name)
        with database.admin(name) as admin:
            assert admin.execute(exists).fetchone() == (False,)
        migrate(database, "p59_17", name)
        with database.admin(name) as admin:
            assert admin.execute(exists).fetchone() == (True,)


# B167 AG-4: the 14-day checkpoint purge keeps recent and held threads, is scheduler-only and rolls back.
