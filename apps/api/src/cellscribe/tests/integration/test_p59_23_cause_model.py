from collections.abc import Iterator
from uuid import UUID

import pytest

from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version
from cellscribe.tests.integration.p52_tools import add_world

pytestmark = pytest.mark.integration

PRIOR = "p59_22"
HEAD = "p59_23"
TABLE = "analysis.cause_model"
INSERT = (
    "INSERT INTO analysis.cause_model (workspace_id, model, labels) "
    'VALUES (:w, CAST(\'{"classes": {}, "features": {}}\' AS jsonb), 0)'
)
EXISTS = "SELECT to_regclass('analysis.cause_model')"
COUNT = "SELECT count(*) FROM analysis.cause_model WHERE workspace_id = :w"


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p5923_scratch") as name:
        yield name


def two_workspaces(database: Database) -> tuple[UUID, UUID]:
    with database.admin() as admin:
        return add_world(admin).workspace, add_world(admin).workspace


def test_forced_row_security_the_tenant_policy_and_exact_grants(database: Database) -> None:
    with database.admin() as admin:
        flags = admin.execute(
            "SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = %s::regclass", (TABLE,)
        ).fetchone()
        assert flags == (True, True)
        policy = admin.execute(
            "SELECT qual, with_check, roles FROM pg_policies "
            "WHERE schemaname || '.' || tablename = %s AND policyname = 'tenant_isolation'",
            (TABLE,),
        ).fetchone()
        assert policy is not None
        assert "current_workspace()" in str(policy[0])
        assert "current_workspace()" in str(policy[1])
        assert policy[2] == ["cs_app"]
        for privilege in ("SELECT", "INSERT", "UPDATE", "DELETE"):
            got = admin.execute("SELECT has_table_privilege('cs_app', %s, %s)", (TABLE, privilege))
            assert got.fetchone() == (True,), privilege
        for role, expected in (("cs_support", True), ("cs_scheduler", False), ("cs_operator", False)):
            row = admin.execute("SELECT has_table_privilege(%s, %s, 'SELECT')", (role, TABLE))
            assert row.fetchone() == (expected,), role


def test_a_workspace_sees_and_changes_only_its_own_model(database: Database) -> None:
    first, second = two_workspaces(database)
    as_first, as_second = As(workspace=first), As(workspace=second)
    assert run(database, INSERT, {"w": first}, as_first) == 1
    assert run(database, INSERT, {"w": second}, as_second) == 1
    assert scalar(database, COUNT, {"w": first}, as_first) == 1
    assert scalar(database, COUNT, {"w": second}, as_first) == 0
    assert scalar(database, COUNT, {"w": first}, As()) == 0
    assert (
        run(database, "DELETE FROM analysis.cause_model WHERE workspace_id = :w", {"w": second}, as_first)
        == 0
    )
    update = "UPDATE analysis.cause_model SET labels = 5 WHERE workspace_id = :w"
    assert run(database, update, {"w": second}, as_first) == 0
    with database.admin() as admin:
        row = admin.execute("SELECT labels FROM analysis.cause_model WHERE workspace_id = %s", (second,))
        assert row.fetchone() == (0,)


def test_writing_for_another_workspace_or_with_no_workspace_is_refused(database: Database) -> None:
    first, second = two_workspaces(database)
    assert refusal(run(database, INSERT, {"w": second}, As(workspace=first))) == "42501"
    assert refusal(run(database, INSERT, {"w": first}, As())) == "42501"
    assert run(database, INSERT, {"w": first}, As(workspace=first)) == 1
    duplicate = run(database, INSERT, {"w": first}, As(workspace=first))
    assert refusal(duplicate) == "23505"


def test_a_negative_label_count_is_refused(database: Database) -> None:
    first, _ = two_workspaces(database)
    bad = INSERT.replace(", 0)", ", -1)")
    assert refusal(run(database, bad, {"w": first}, As(workspace=first))) == "23514"


def test_the_table_goes_down_and_up_again(database: Database, scratch: str) -> None:
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD
        assert admin.execute(EXISTS).fetchone() == ("analysis.cause_model",)
    rollback(database, PRIOR, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == PRIOR
        assert admin.execute(EXISTS).fetchone() == (None,)
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert admin.execute(EXISTS).fetchone() == ("analysis.cause_model",)


# Migration p59_23: forced row-level security on the cause model, cross-workspace refusals, down and up.
