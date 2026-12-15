from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version

pytestmark = pytest.mark.integration

PRIOR = "p59_19"
HEAD = "p59_22"
FUNCTION = "SELECT to_regprocedure('core.held_job_count()')"
GRANT = "SELECT has_function_privilege('cs_app', 'core.held_job_count()', 'EXECUTE')"
PUBLIC_GRANT = "SELECT has_function_privilege('public', 'core.held_job_count()', 'EXECUTE')"


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p5922_scratch") as name:
        yield name


def test_the_held_job_definer_is_closed_to_public_and_goes_down_and_up(
    database: Database, scratch: str
) -> None:
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD
        assert admin.execute(GRANT).fetchone() == (True,)
        assert admin.execute(PUBLIC_GRANT).fetchone() == (False,)
    rollback(database, PRIOR, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == PRIOR
        assert admin.execute(FUNCTION).fetchone() == (None,)
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert admin.execute(FUNCTION).fetchone() is not None


# Migration p59_22: the held-job definer is granted to the app login only, and goes down and up again.
