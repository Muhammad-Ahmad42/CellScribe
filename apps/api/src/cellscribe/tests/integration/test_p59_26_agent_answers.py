import pytest

from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database

pytestmark = pytest.mark.integration
HAS = (
    "SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'agent' "
    "AND table_name = 'agent_run' AND column_name = 'question_message_id')"
)


def test_the_migration_applies_and_rolls_back(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "p59_26", name)
        with database.admin(name) as admin:
            assert admin.execute(HAS).fetchone() == (True,)
        rollback(database, "p59_25", name)
        with database.admin(name) as admin:
            assert admin.execute(HAS).fetchone() == (False,)


# The p59_26 column: the question's Message-ID on an agent run, applied and rolled back.
