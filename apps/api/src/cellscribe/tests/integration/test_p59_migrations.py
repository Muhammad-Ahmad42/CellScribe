import asyncio
from collections.abc import Iterator

import pytest
from alembic.script import ScriptDirectory

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.harness import Database, alembic_config, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version
from cellscribe.tests.integration.probe import forced, probe, rows_of
from cellscribe.tests.integration.samples import sample_row
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

START = "p58_12"
HEAD = "p59_02"
NEW_TABLES = ("field.device", "field.enrolment_code")
DEFINERS = (
    "field.issue_enrolment_code(uuid, uuid, bytea, timestamptz)",
    "field.enrolment_code_lookup(bytea)",
    "field.enrol_device(uuid, uuid, bytea, text, text, text, text)",
    "field.device_lookup(bytea)",
    "field.revoke_device(uuid, text)",
)
CLOSED = """
SELECT NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    WHERE a.grantee = 0),
       pg_get_userbyid(p.proowner), p.prosecdef, coalesce(p.proconfig::text, '')
  FROM pg_proc p WHERE p.oid = %s::regprocedure
"""


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p59_scratch") as name:
        yield name


def test_p59_chains_on_p58_12_and_goes_up_down_and_up(database: Database, scratch: str) -> None:
    script = ScriptDirectory.from_config(alembic_config(database))
    assert script.get_heads() == ["p59_09"]
    assert [found.revision for found in script.walk_revisions(START, HEAD)] == [HEAD, "p59_01", START]
    migrate(database, START, scratch)
    migrate(database, HEAD, scratch)
    rollback(database, START, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == START
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD


def test_p59_tables_are_forced_and_refuse_another_workspace(database: Database) -> None:
    problems: list[str] = []
    with database.admin() as admin:
        org = seed.organisation(admin)
        a, b = seed.workspace(admin, org), seed.workspace(admin, org)
        for table in NEW_TABLES:
            if not forced(admin, table):
                problems.append(f"{table}: row-level security is not enabled and forced")
            seed_row(admin, sample_row(admin, table, a))
            seed_row(admin, sample_row(admin, table, b))
            problems += asyncio.run(probe(database, admin, table, a, b))
            if rows_of(admin, table, a) != 1:
                problems.append(f"{table}: the other workspace's row changed")
    assert problems == []


def test_p59_definers_are_closed_to_public_and_owned_by_cs_definer(database: Database) -> None:
    with database.admin() as admin:
        for signature in DEFINERS:
            closed, owner, definer, config = admin.execute(CLOSED, (signature,)).fetchone() or (0, 0, 0, "")
            assert (closed, owner, definer) == (True, "cs_definer", True), signature
            assert "search_path=pg_catalog, core, pg_temp" in str(config), signature


# Migration tests for p59 (batch 5.9 devices): chain and round trip, tenancy of both tables, closed definers.
