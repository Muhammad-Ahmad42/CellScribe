from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import (
    Admin,
    Database,
    bootstrap,
    migrate,
    rollback,
    running_postgres,
)
from cellscribe.tests.integration.migration_tools import scratch_database, version

pytestmark = pytest.mark.integration

START = "p59_14"
HEAD = "p59_15"
STRONG_LOCKS = """
SELECT p.oid::regprocedure::text
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
   AND p.prosrc ~* 'core\\.workspace\\M[^;]*\\mfor\\s+update\\M'
 ORDER BY 1
"""
BODY = "SELECT prosrc FROM pg_proc WHERE oid = 'core.apply_membership(uuid, uuid, text, text)'::regprocedure"


@pytest.fixture(scope="module")
def pinned() -> Iterator[Database]:
    with running_postgres() as started:
        bootstrap(started)
        yield started


@pytest.fixture
def scratch(pinned: Database) -> Iterator[str]:
    with scratch_database(pinned, "cellscribe_p59_15_scratch") as name:
        yield name


def body_of(admin: Admin) -> str:
    row = admin.execute(BODY).fetchone()
    return str(row[0]) if row else ""


def strong_locks(admin: Admin) -> list[str]:
    return [str(row[0]) for row in admin.execute(STRONG_LOCKS).fetchall()]


def test_no_function_locks_the_workspace_row_for_update(database: Database) -> None:
    with database.admin() as admin:
        assert strong_locks(admin) == []
        assert "FOR NO KEY UPDATE" in body_of(admin)


def test_membership_lock_goes_up_down_and_up(pinned: Database, scratch: str) -> None:
    migrate(pinned, START, scratch)
    with pinned.admin(scratch) as admin:
        assert "FOR NO KEY UPDATE" not in body_of(admin)
        assert "core.event_outbox" in body_of(admin)
        assert strong_locks(admin) == [
            "core.apply_membership(uuid,uuid,text,text)",
            "core.set_workspace_zone(uuid,text,integer)",
        ]
    migrate(pinned, HEAD, scratch)
    with pinned.admin(scratch) as admin:
        assert version(admin) == HEAD
        assert strong_locks(admin) == []
    rollback(pinned, START, scratch)
    with pinned.admin(scratch) as admin:
        assert version(admin) == START
        assert "FOR NO KEY UPDATE" not in body_of(admin)
        assert "core.event_outbox" in body_of(admin)
    migrate(pinned, HEAD, scratch)
    with pinned.admin(scratch) as admin:
        assert strong_locks(admin) == []


# B167 AD-4: no definer locks core.workspace FOR UPDATE, and the membership function's change round-trips.
