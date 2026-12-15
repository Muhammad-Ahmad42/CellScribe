import pytest

from cellscribe.tests.integration.calls import As, Refused, scalar
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import new_workspace, scratch_database

pytestmark = pytest.mark.integration
NAME = "SELECT core.current_workspace_name()"
EXISTS = "SELECT to_regprocedure('core.current_workspace_name()') IS NOT NULL"


def test_the_workspace_name_definer_answers_only_for_the_current_workspace(database: Database) -> None:
    with database.admin() as admin:
        first, second = new_workspace(admin), new_workspace(admin)
        names = {
            row[0]: row[1]
            for row in admin.execute(
                "SELECT id, name FROM core.workspace WHERE id = ANY(%s)", ([first, second],)
            ).fetchall()
        }
    assert scalar(database, NAME, {}, As(workspace=first)) == names[first]
    assert scalar(database, NAME, {}, As(workspace=second)) == names[second]
    assert not isinstance(scalar(database, NAME, {}, As(workspace=first)), Refused)
    assert scalar(database, NAME, {}, As()) is None


def test_the_migration_applies_and_rolls_back(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "p59_24", name)
        with database.admin(name) as admin:
            assert admin.execute(EXISTS).fetchone() == (True,)
        rollback(database, "p59_23", name)
        with database.admin(name) as admin:
            assert admin.execute(EXISTS).fetchone() == (False,)


# The p59_24 definer: the current workspace's name for jobs, and the migration's apply and roll back.
