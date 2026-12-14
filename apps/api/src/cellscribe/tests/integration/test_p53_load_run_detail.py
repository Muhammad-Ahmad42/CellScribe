from uuid import UUID

import pytest

from cellscribe.tests.integration.calls import As, run
from cellscribe.tests.integration.harness import Admin, Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version
from cellscribe.tests.integration.p52_tools import World
from cellscribe.tests.integration.p53_tools import add_p53_world, add_run

pytestmark = pytest.mark.integration

DETAIL = (
    "SELECT state, finished_at IS NOT NULL, issues_all, issues_critical, issues_major, issues_minor "
    "FROM analysis.load_run WHERE load_id = :l"
)


BULK = (
    "WITH made AS (INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
    "SELECT %s, 'bulk-' || gen_random_uuid(), 'NR', current_date, current_date FROM generate_series(1, %s) "
    "RETURNING id) "
    "INSERT INTO analysis.issue (id, workspace_id, run_id, cell_id, slot, day, impact, rank, severity) "
    "SELECT gen_random_uuid(), %s, %s, id, 1, current_date, 1, 1, %s FROM made"
)


def add_issues(admin: Admin, world: World, run_id: UUID, kinds: dict[str, int]) -> None:
    for severity, count in kinds.items():
        admin.execute(BULK, (world.workspace, count, world.workspace, run_id, severity))


def test_a_done_run_carries_its_counts_and_finish_time(database: Database) -> None:
    with database.admin() as admin:
        world, run_id = add_p53_world(admin)
        admin.execute("UPDATE analysis.run SET finished_at = now() WHERE id = %s", (run_id,))
        add_issues(admin, world, run_id, {"critical": 2, "major": 3, "minor": 1})
    rows = run(database, DETAIL, {"l": world.load}, As(workspace=world.workspace))
    assert rows == [("done", True, 6, 2, 3, 1)]


def test_a_running_run_has_null_counts(database: Database) -> None:
    with database.admin() as admin:
        world, run_id = add_p53_world(admin)
        admin.execute("UPDATE analysis.run SET state = 'running' WHERE id = %s", (run_id,))
        add_issues(admin, world, run_id, {"major": 2})
    rows = run(database, DETAIL, {"l": world.load}, As(workspace=world.workspace))
    assert rows == [("running", False, None, None, None, None)]


def test_a_done_run_without_issues_counts_zero(database: Database) -> None:
    with database.admin() as admin:
        world, _ = add_p53_world(admin)
    rows = run(database, DETAIL, {"l": world.load}, As(workspace=world.workspace))
    assert rows == [("done", False, 0, 0, 0, 0)]


def test_another_workspaces_issues_are_not_counted(database: Database) -> None:
    with database.admin() as admin:
        a, a_run = add_p53_world(admin)
        b, b_run = add_p53_world(admin)
        add_issues(admin, a, a_run, {"minor": 1})
        add_issues(admin, b, b_run, {"critical": 4})
    as_a = As(workspace=a.workspace)
    assert run(database, DETAIL, {"l": a.load}, as_a) == [("done", False, 1, 0, 0, 1)]
    assert run(database, DETAIL, {"l": b.load}, as_a) == []
    assert run(database, DETAIL, {"l": b.load}, As(workspace=b.workspace)) == [("done", False, 4, 4, 0, 0)]


def test_the_view_goes_down_to_p53_06_and_up_again(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "p53_07", name)
        with database.admin(name) as admin:
            world, run_id = add_p53_world(admin)
            add_run(admin, world)
        rollback(database, "p53_06", name)
        with database.admin(name) as admin:
            assert version(admin) == "p53_06"
            cols = admin.execute(
                "SELECT string_agg(attname, ',' ORDER BY attnum) FROM pg_attribute "
                "WHERE attrelid = 'analysis.load_run'::regclass AND attnum > 0"
            ).fetchone()
            assert cols == ("load_id,run_id,state,started_at",)
            for role in ("cs_app", "cs_support"):
                got = admin.execute("SELECT has_table_privilege(%s, 'analysis.load_run', 'SELECT')", (role,))
                assert got.fetchone() == (True,)
            assert admin.execute("SELECT run_id FROM analysis.load_run").fetchone() == (run_id,)
        migrate(database, "p53_07", name)
        with database.admin(name) as admin:
            assert version(admin) == "p53_07"
            options = admin.execute(
                "SELECT reloptions FROM pg_class WHERE oid = 'analysis.load_run'::regclass"
            )
            assert options.fetchone() == (["security_invoker=true"],)


def test_the_count_uses_the_tenant_index(database: Database) -> None:
    with database.admin() as admin:
        world, run_id = add_p53_world(admin)
        add_issues(admin, world, run_id, {"major": 2000})
        other, other_run = add_p53_world(admin)
        add_issues(admin, other, other_run, {"critical": 2000})
        admin.execute("ANALYZE analysis.issue")
        plan = admin.execute(
            "EXPLAIN SELECT * FROM analysis.load_run WHERE load_id = %s", (world.load,)
        ).fetchall()
    text = "\n".join(str(r[0]) for r in plan)
    assert "Seq Scan on issue" not in text
    assert "issue_" in text


# Batch 5.3: the widened load_run view, its counts, nulls, tenancy, index use and the round trip.
