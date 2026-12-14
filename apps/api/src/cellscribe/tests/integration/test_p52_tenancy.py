import pytest

from cellscribe.tests.integration.calls import As, Refused, refusal, run, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.migration_tools import new_workspace
from cellscribe.tests.integration.p52_tools import World, add_everything, add_world

pytestmark = pytest.mark.integration

TABLES = {
    "intake.source_test": {"SELECT", "INSERT", "UPDATE"},
    "intake.source_test_reject": {"SELECT"},
    "intake.duplicate": {"SELECT", "INSERT"},
    "kpi.load_row": {"SELECT", "INSERT"},
    "net.topology_import": {"SELECT", "INSERT", "UPDATE"},
    "net.topology_reject": {"SELECT"},
}
PRIVILEGES = ("SELECT", "INSERT", "UPDATE", "DELETE")
COUNT = "SELECT count(*) FROM TABLE WHERE workspace_id = :w"
COUNT_ALL = "SELECT count(*) FROM TABLE"
TOUCH = "UPDATE TABLE SET workspace_id = workspace_id WHERE workspace_id = :w"
ERASE = "DELETE FROM TABLE WHERE workspace_id = :w"
LOAD_ROW = (
    "INSERT INTO kpi.load_row (workspace_id, load_id, cell_id, day, file_row) VALUES (:w, :l, :c, now(), 1)"
)
DUPLICATE = (
    "INSERT INTO intake.duplicate (id, workspace_id, source_id, file_name, via, duplicate_of, request_key) "
    "VALUES (gen_random_uuid(), :w, :s, 'a.csv', 'upload', :f, 'k')"
)


def two_worlds(database: Database) -> tuple[World, World]:
    with database.admin() as admin:
        a, b = add_world(admin), add_world(admin)
        for world in (a, b):
            add_everything(admin, world)
    return a, b


def test_forced_row_security_the_tenant_policy_and_exact_grants(database: Database) -> None:
    with database.admin() as admin:
        for table, allowed in TABLES.items():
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
                assert got.fetchone() == (privilege in allowed,), (table, privilege)
            support = admin.execute("SELECT has_table_privilege('cs_support', %s, 'SELECT')", (table,))
            assert support.fetchone() == (True,)
            for role in ("cs_scheduler", "cs_operator"):
                row = admin.execute("SELECT has_table_privilege(%s, %s, 'SELECT')", (role, table))
                assert row.fetchone() == (False,), (role, table)


def test_reject_ids_are_never_written_by_cs_app_but_the_other_columns_are(database: Database) -> None:
    with database.admin() as admin:
        for table in ("intake.source_test_reject", "net.topology_reject"):
            query = "SELECT has_column_privilege('cs_app', %s, %s, 'INSERT')"
            assert admin.execute(query, (table, "id")).fetchone() == (False,)
            assert admin.execute(query, (table, "workspace_id")).fetchone() == (True,)
            assert admin.execute(query, (table, "reason_code")).fetchone() == (True,)


@pytest.mark.parametrize("table", list(TABLES))
def test_a_workspace_never_reads_or_writes_anothers_rows(database: Database, table: str) -> None:
    a, b = two_worlds(database)
    as_a = As(workspace=a.workspace)
    assert scalar(database, COUNT.replace("TABLE", table), {"w": b.workspace}, as_a) == 0
    assert scalar(database, COUNT.replace("TABLE", table), {"w": a.workspace}, as_a) == 1
    assert scalar(database, COUNT.replace("TABLE", table), {"w": a.workspace}, As()) == 0
    if "UPDATE" in TABLES[table]:
        assert run(database, TOUCH.replace("TABLE", table), {"w": b.workspace}, as_a) == 0
    assert refusal(run(database, ERASE.replace("TABLE", table), {"w": a.workspace}, as_a)) == "42501"
    with database.admin() as admin:
        count = admin.execute(COUNT.replace(":w", "%s").replace("TABLE", table), (b.workspace,))
        assert count.fetchone() == (1,)


def test_inserting_for_another_workspace_is_refused_and_for_your_own_accepted(database: Database) -> None:
    a, b = two_worlds(database)
    as_a = As(workspace=a.workspace)
    own = {"w": a.workspace, "l": a.load, "c": a.cell}
    assert run(database, LOAD_ROW.replace("now()", "now() - interval '1 day'"), own, as_a) == 1
    other = {"w": b.workspace, "l": b.load, "c": b.cell}
    assert refusal(run(database, LOAD_ROW, other, as_a)) == "42501"
    assert run(database, DUPLICATE, {"w": a.workspace, "s": a.source, "f": a.file}, as_a) == 1
    assert refusal(run(database, DUPLICATE, {"w": b.workspace, "s": b.source, "f": b.file}, as_a)) == "42501"


def test_a_tenant_cannot_point_a_row_at_another_workspaces_parent(database: Database) -> None:
    a, b = two_worlds(database)
    result = run(
        database, DUPLICATE, {"w": a.workspace, "s": a.source, "f": b.file}, As(workspace=a.workspace)
    )
    assert isinstance(result, Refused)
    assert result.sqlstate == "23503"


def test_a_workspace_with_nothing_set_sees_no_rows_in_any_new_table(database: Database) -> None:
    with database.admin() as admin:
        world = add_world(admin, new_workspace(admin))
        add_everything(admin, world)
    for table in TABLES:
        assert scalar(database, COUNT_ALL.replace("TABLE", table), None, As()) == 0, table


# Batch 5.2 tenancy: forced row-level security, the policy, exact grants and cross-workspace refusals.
