import asyncio
from collections.abc import Iterator

import psycopg
import pytest

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.probe import forced, probe
from cellscribe.tests.integration.samples import sample_row
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

PROBE = "core.zz_probe"


@pytest.fixture
def owner(database: Database) -> Iterator[psycopg.Connection[tuple[object, ...]]]:
    url = database.url("cs_migrator")
    with psycopg.connect(
        host=url.host, port=url.port, user=url.username, password=url.password, dbname=url.database
    ) as connection:
        connection.autocommit = True
        connection.execute("SET ROLE cs_owner")
        connection.execute("CREATE TABLE core.zz_probe (workspace_id uuid NOT NULL, note text NOT NULL)")
        try:
            yield connection
        finally:
            connection.execute("DROP TABLE core.zz_probe")


def _probe_problems(database: Database) -> list[str]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        a, b = seed.workspace(admin, org), seed.workspace(admin, org)
        seed_row(admin, sample_row(admin, PROBE, a))
        seed_row(admin, sample_row(admin, PROBE, b))
        return asyncio.run(probe(database, admin, PROBE, a, b))


def test_the_probe_catches_a_table_without_the_helper(
    database: Database, owner: psycopg.Connection[tuple[object, ...]]
) -> None:
    owner.execute("GRANT SELECT, INSERT, UPDATE, DELETE ON core.zz_probe TO cs_app")
    problems = _probe_problems(database)
    assert any("no setting" in problem for problem in problems)
    assert any("insert for another workspace" in problem for problem in problems)


def test_the_helper_isolates_a_table_made_by_the_owner(
    database: Database, owner: psycopg.Connection[tuple[object, ...]]
) -> None:
    for statement in secure_tenant_table(PROBE):
        owner.execute(statement)
    with database.admin() as admin:
        assert forced(admin, PROBE)
        roles = admin.execute(
            "SELECT polname, polroles::regrole[]::text[] FROM pg_policy WHERE polrelid = %s::regclass "
            "ORDER BY polname",
            (PROBE,),
        ).fetchall()
    assert roles == [("support_read", ["cs_support"]), ("tenant_isolation", ["cs_app"])]
    assert _probe_problems(database) == []


# The forced-RLS helper, applied by cs_owner, isolates a new table; the probe flags a table without it.
