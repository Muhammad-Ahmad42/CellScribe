import pytest

from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database

pytestmark = pytest.mark.integration

READ = (
    "SELECT attname FROM pg_attribute WHERE attrelid = 'intake.mail_message'::regclass "
    "AND attnum > 0 AND NOT attisdropped AND has_column_privilege('cs_support', attrelid, attnum, 'SELECT') "
    "ORDER BY attname"
)
ALL = (
    "SELECT attname FROM pg_attribute "
    "WHERE attrelid = 'intake.mail_message'::regclass AND attnum > 0 AND NOT attisdropped"
)


def readable(database: Database, name: str) -> set[str]:
    with database.admin(name) as admin:
        return {str(row[0]) for row in admin.execute(READ).fetchall()}


def test_support_keeps_every_column_but_the_text_and_the_headers(database: Database) -> None:
    with scratch_database(database, "cellscribe_p51_11") as name:
        migrate(database, "head", name)
        with database.admin(name) as admin:
            every = {str(row[0]) for row in admin.execute(ALL).fetchall()}
        assert readable(database, name) == every - {"body_masked", "headers"}


def test_the_downgrade_gives_headers_back_and_the_upgrade_takes_them_again(database: Database) -> None:
    with scratch_database(database, "cellscribe_p51_11") as name:
        migrate(database, "head", name)
        rollback(database, "p51_10", name)
        assert "headers" in readable(database, name)
        assert "body_masked" not in readable(database, name)
        migrate(database, "head", name)
        assert "headers" not in readable(database, name)


# Tests for p51_11: the support column grant leaves out the headers.
