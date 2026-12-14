from collections.abc import Iterator

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.p52_tools import add_everything, add_world, hold, login, migrated_scratch

pytestmark = pytest.mark.integration

AGES = ("20 days", "40 days", "100 days", "4 years", "6 years")
KEPT = {
    "intake.duplicate": {"20 days", "40 days"},
    "intake.source_test": {"20 days"},
    "intake.source_test_reject": {"20 days"},
    "net.topology_reject": {"20 days", "40 days"},
    "kpi.load_row": {"20 days", "40 days", "100 days", "4 years"},
}
OWNERS = {
    "intake.duplicate": "SELECT DISTINCT workspace_id FROM intake.duplicate",
    "intake.source_test": "SELECT DISTINCT workspace_id FROM intake.source_test",
    "intake.source_test_reject": "SELECT DISTINCT workspace_id FROM intake.source_test_reject",
    "net.topology_reject": "SELECT DISTINCT workspace_id FROM net.topology_reject",
    "kpi.load_row": "SELECT DISTINCT workspace_id FROM kpi.load_row",
}
PURGES = (
    "intake.purge_duplicates",
    "intake.purge_source_tests",
    "core.purge_topology_rejects",
    "core.purge_load_rows",
)
BULK = (
    "INSERT INTO intake.duplicate (id, workspace_id, source_id, file_name, via, duplicate_of, request_key, "
    "received_at) SELECT gen_random_uuid(), %s, %s, 'a.csv', 'upload', %s, 'bulk-' || n, "
    "now() - interval '100 days' FROM generate_series(1, 10001) n"
)


@pytest.fixture(scope="module")
def scratch(database: Database) -> Iterator[str]:
    with migrated_scratch(database) as name:
        yield name


def test_each_purge_keeps_what_its_period_keeps_and_skips_held_workspaces(
    database: Database, scratch: str
) -> None:
    with database.admin(scratch) as admin:
        worlds = {}
        for age in AGES:
            worlds[age] = add_world(admin)
            add_everything(admin, worlds[age], age)
        held = add_world(admin)
        add_everything(admin, held, "6 years")
        hold(admin, held.workspace)
    with login(database, "cs_scheduler", scratch) as scheduler:
        results = [scheduler.execute(f"SELECT {name}()").fetchone() for name in PURGES]
        again = [scheduler.execute(f"SELECT {name}()").fetchone() for name in PURGES]
    assert results == [(3,), (4,), (3,), (1,)]
    assert again == [(0,), (0,), (0,), (0,)]
    with database.admin(scratch) as admin:
        for table, kept in KEPT.items():
            owners = admin.execute(OWNERS[table]).fetchall()
            found = {str(row[0]) for row in owners}
            expected = {str(worlds[age].workspace) for age in kept} | {str(held.workspace)}
            assert found == expected, table
        events = admin.execute(
            "SELECT count(*) FROM audit.platform_event WHERE action = 'retention.purged' "
            "AND target LIKE ANY (ARRAY['intake.duplicate%', 'intake.source_test%', 'net.topology_reject%', "
            "'kpi.load_row%'])"
        ).fetchone()
        assert events == (4,)


def test_a_purge_stops_at_its_batch_of_ten_thousand(database: Database, scratch: str) -> None:
    with database.admin(scratch) as admin:
        world = add_world(admin)
        admin.execute(BULK, (world.workspace, world.source, world.file))
    with login(database, "cs_scheduler", scratch) as scheduler:
        rows = [scheduler.execute("SELECT intake.purge_duplicates()").fetchone() for _ in range(3)]
    assert rows == [(10000,), (1,), (0,)]


# Batch 5.2 purges: the periods of duplicates, tests, site-list rejects and load rows, holds and batches.
