from collections.abc import Iterator

import psycopg
import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import add_chain, scratch_database

pytestmark = pytest.mark.integration

HOLD = (
    "INSERT INTO intake.hold (id, workspace_id, message_id, stage, reason_codes) "
    "VALUES (%s, %s, %s, 'gate', %s::text[])"
)
SOURCE = (
    "INSERT INTO intake.source (id, workspace_id, kind, name, mailbox_id) VALUES (%s, %s, %s, 'Inbox', %s)"
)


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p51_10") as name:
        migrate(database, "head", name)
        yield name


def hold(admin: psycopg.Connection, workspace: object, message: object, codes: str) -> None:
    admin.execute(HOLD, (uuid7(), workspace, message, codes))


def test_a_hold_with_scan_unavailable_is_accepted_and_an_unknown_code_refused(database: Database) -> None:
    with database.admin() as admin:
        chain = add_chain(admin)
        hold(admin, chain.workspace, chain.message, "{scan_unavailable}")
        with pytest.raises(psycopg.errors.CheckViolation):
            hold(admin, chain.workspace, add_chain(admin).message, "{not_a_reason}")
        with pytest.raises(psycopg.errors.CheckViolation):
            hold(admin, chain.workspace, chain.message, "{}")


def test_a_second_mailbox_source_for_one_mailbox_is_refused(database: Database) -> None:
    with database.admin() as admin:
        chain = add_chain(admin)
        admin.execute(SOURCE, (uuid7(), chain.workspace, "mailbox", chain.mailbox))
        with pytest.raises(psycopg.errors.UniqueViolation):
            admin.execute(SOURCE, (uuid7(), chain.workspace, "mailbox", chain.mailbox))
        other = add_chain(admin)
        admin.execute(SOURCE, (uuid7(), other.workspace, "mailbox", other.mailbox))


def test_an_upload_source_is_unaffected_by_the_mailbox_index(database: Database) -> None:
    with database.admin() as admin:
        chain = add_chain(admin)
        admin.execute(SOURCE, (uuid7(), chain.workspace, "mailbox", chain.mailbox))
        count = admin.execute(
            "SELECT count(*) FROM intake.source WHERE workspace_id = %s", (chain.workspace,)
        ).fetchone()
        assert count == (2,)


def test_the_downgrade_refuses_when_a_hold_has_the_new_reason(database: Database, scratch: str) -> None:
    with database.admin(scratch) as admin:
        chain = add_chain(admin)
        hold(admin, chain.workspace, chain.message, "{scan_unavailable}")
    with pytest.raises(Exception, match="cannot roll back p51_10"):
        rollback(database, "p51_09", scratch)
    with database.admin(scratch) as admin:
        admin.execute("DELETE FROM intake.hold")
    rollback(database, "p51_09", scratch)
    with database.admin(scratch) as admin:
        chain = add_chain(admin)
        with pytest.raises(psycopg.errors.CheckViolation):
            hold(admin, chain.workspace, chain.message, "{scan_unavailable}")
    migrate(database, "head", scratch)


# Tests for p51_10: the new hold reason and the one-source-per-mailbox index.
