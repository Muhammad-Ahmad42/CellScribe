from uuid import UUID

import pytest

from cellscribe.tests.integration.calls import As, Refused, refusal, run, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.p52_tools import World
from cellscribe.tests.integration.p53_tools import add_p53_world

pytestmark = pytest.mark.integration

TABLES = ("analysis.run_load", "analysis.run_step", "analysis.cause_type")
PRIVILEGES = ("SELECT", "INSERT", "UPDATE", "DELETE")
COUNT = "SELECT count(*) FROM TABLE WHERE workspace_id = :w"
ERASE = "DELETE FROM TABLE WHERE workspace_id = :w"
VIEW_COUNT = "SELECT count(*) FROM analysis.load_run WHERE load_id = :l"
RUN_LOAD = "INSERT INTO analysis.run_load (workspace_id, run_id, load_id) VALUES (:w, :r, :l)"
RUN_STEP = "INSERT INTO analysis.run_step (workspace_id, run_id, key) VALUES (:w, :r, 'rank_impact')"
CAUSE_TYPE = (
    "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name) "
    "VALUES (gen_random_uuid(), :w, 'other', 'power', 'Power')"
)


def two_worlds(database: Database) -> tuple[tuple[World, UUID], tuple[World, UUID]]:
    with database.admin() as admin:
        return add_p53_world(admin), add_p53_world(admin)


def test_forced_row_security_the_tenant_policy_and_exact_grants(database: Database) -> None:
    with database.admin() as admin:
        for table in TABLES:
            flags = admin.execute(
                "SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = %s::regclass", (table,)
            ).fetchone()
            assert flags == (True, True), table
            policy = admin.execute(
                "SELECT qual, with_check, roles FROM pg_policies "
                "WHERE schemaname || '.' || tablename = %s AND policyname = 'tenant_isolation'",
                (table,),
            ).fetchone()
            assert policy is not None, table
            assert "current_workspace()" in str(policy[0])
            assert "current_workspace()" in str(policy[1])
            assert policy[2] == ["cs_app"]
            for privilege in PRIVILEGES:
                got = admin.execute("SELECT has_table_privilege('cs_app', %s, %s)", (table, privilege))
                assert got.fetchone() == (True,), (table, privilege)
            for role, expected in (("cs_support", True), ("cs_scheduler", False), ("cs_operator", False)):
                row = admin.execute("SELECT has_table_privilege(%s, %s, 'SELECT')", (role, table))
                assert row.fetchone() == (expected,), (role, table)


def test_the_view_is_security_invoker_and_read_only_for_the_app_and_support(database: Database) -> None:
    with database.admin() as admin:
        options = admin.execute(
            "SELECT reloptions FROM pg_class WHERE oid = 'analysis.load_run'::regclass"
        ).fetchone()
        assert options == (["security_invoker=true"],)
        columns = admin.execute(
            "SELECT a.attname FROM pg_attribute a WHERE a.attrelid = 'analysis.load_run'::regclass "
            "AND a.attnum > 0 ORDER BY a.attnum"
        ).fetchall()
        assert [str(c[0]) for c in columns] == [
            "load_id",
            "run_id",
            "state",
            "started_at",
            "finished_at",
            "issues_all",
            "issues_critical",
            "issues_major",
            "issues_minor",
        ]
        for role, expected in (("cs_app", True), ("cs_support", True), ("cs_scheduler", False)):
            row = admin.execute("SELECT has_table_privilege(%s, 'analysis.load_run', 'SELECT')", (role,))
            assert row.fetchone() == (expected,), role
        for privilege in ("INSERT", "UPDATE", "DELETE"):
            row = admin.execute("SELECT has_table_privilege('cs_app', 'analysis.load_run', %s)", (privilege,))
            assert row.fetchone() == (False,), privilege


def test_the_view_shows_each_workspace_only_its_own_loads(database: Database) -> None:
    (a, a_run), (b, b_run) = two_worlds(database)
    as_a = As(workspace=a.workspace)
    assert scalar(database, VIEW_COUNT, {"l": a.load}, as_a) == 1
    assert scalar(database, VIEW_COUNT, {"l": b.load}, as_a) == 0
    assert scalar(database, VIEW_COUNT, {"l": a.load}, As()) == 0
    row = run(database, "SELECT run_id, state FROM analysis.load_run", {}, as_a)
    assert row == [(a_run, "done")]
    assert b_run is not None


@pytest.mark.parametrize("table", TABLES)
def test_a_workspace_never_reads_or_deletes_anothers_rows(database: Database, table: str) -> None:
    (a, _), (b, _) = two_worlds(database)
    as_a = As(workspace=a.workspace)
    assert scalar(database, COUNT.replace("TABLE", table), {"w": b.workspace}, as_a) == 0
    assert scalar(database, COUNT.replace("TABLE", table), {"w": a.workspace}, as_a) == 1
    assert scalar(database, COUNT.replace("TABLE", table), {"w": a.workspace}, As()) == 0
    assert run(database, ERASE.replace("TABLE", table), {"w": b.workspace}, as_a) == 0
    with database.admin() as admin:
        count = admin.execute(COUNT.replace(":w", "%s").replace("TABLE", table), (b.workspace,))
        assert count.fetchone() == (1,)


def test_inserting_for_another_workspace_is_refused(database: Database) -> None:
    (a, a_run), (b, b_run) = two_worlds(database)
    as_a = As(workspace=a.workspace)
    assert refusal(run(database, RUN_LOAD, {"w": b.workspace, "r": b_run, "l": b.load}, as_a)) == "42501"
    assert refusal(run(database, RUN_STEP, {"w": b.workspace, "r": b_run}, as_a)) == "42501"
    assert refusal(run(database, CAUSE_TYPE, {"w": b.workspace}, as_a)) == "42501"
    assert run(database, RUN_STEP, {"w": a.workspace, "r": a_run}, as_a) == 1
    assert run(database, CAUSE_TYPE, {"w": a.workspace}, as_a) == 1
    assert (
        refusal(
            run(
                database,
                "INSERT INTO analysis.load_run VALUES (:l, :r, 'done', now())",
                {"l": a.load, "r": a_run},
                as_a,
            )
        )
        == "55000"
    )


def test_a_row_cannot_point_at_another_workspaces_run_or_load(database: Database) -> None:
    (a, a_run), (b, b_run) = two_worlds(database)
    as_a = As(workspace=a.workspace)
    cross_load = run(database, RUN_LOAD, {"w": a.workspace, "r": a_run, "l": b.load}, as_a)
    cross_run = run(database, RUN_STEP, {"w": a.workspace, "r": b_run}, as_a)
    for result in (cross_load, cross_run):
        assert isinstance(result, Refused)
        assert result.sqlstate == "23503"


# Batch 5.3 tenancy: forced row-level security, grants, the security-invoker view, cross-workspace refusals.
