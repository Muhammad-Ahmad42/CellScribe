import re

import pytest

from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import new_workspace, scratch_database

pytestmark = pytest.mark.integration

PUBLIC = re.compile(r"(^\{|,)=X")
SIGNATURE = "core.current_workspace_basics()"
BASICS = (
    "SELECT time_zone, data_health_threshold::text, stale_after_hours::text "
    "FROM core.current_workspace_basics()"
)


def test_the_function_is_a_stable_definer_owned_by_cs_definer_for_cs_app_only(database: Database) -> None:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT pg_get_userbyid(proowner), prosecdef, provolatile, proconfig, proacl::text "
            "FROM pg_proc WHERE oid = %s::regprocedure",
            (SIGNATURE,),
        ).fetchone()
        assert row is not None
        assert row[:4] == ("cs_definer", True, "s", ["search_path=pg_catalog, core, pg_temp"])
        assert not PUBLIC.search(str(row[4]))
        for role, allowed in (("cs_app", True), ("cs_support", False), ("cs_scheduler", False)):
            found = admin.execute(
                "SELECT has_function_privilege(%s, %s::regprocedure, 'EXECUTE')", (role, SIGNATURE)
            ).fetchone()
            assert found == (allowed,), role


def test_cs_app_gets_its_own_values_with_no_user_and_never_another_workspace(database: Database) -> None:
    with database.admin() as admin:
        first, second = new_workspace(admin), new_workspace(admin)
        admin.execute(
            "UPDATE core.workspace SET time_zone = 'Asia/Karachi', "
            'settings = settings || \'{"data_health_threshold": 70, "stale_after_hours": 30}\' WHERE id = %s',
            (first,),
        )
        admin.execute(
            "UPDATE core.workspace SET time_zone = 'Europe/Paris', "
            'settings = settings || \'{"data_health_threshold": "high"}\' WHERE id = %s',
            (second,),
        )
    assert run(database, BASICS, None, As(workspace=first)) == [("Asia/Karachi", "70", "30")]
    assert run(database, BASICS, None, As(workspace=second)) == [("Europe/Paris", None, None)]


def test_no_row_comes_back_with_no_workspace_set(database: Database) -> None:
    assert run(database, BASICS, None, As()) == []


@pytest.mark.parametrize("login", ["cs_support", "cs_scheduler"])
def test_other_logins_are_refused(database: Database, login: str) -> None:
    assert (
        refusal(scalar(database, "SELECT core.current_workspace_basics()", None, As(login=login))) == "42501"
    )


def test_the_step_rolls_back_and_applies_again(database: Database) -> None:
    with scratch_database(database) as name:
        migrate(database, "p52_09", name)
        rollback(database, "-1", name)
        with database.admin(name) as admin:
            row = admin.execute("SELECT to_regprocedure(%s)", (SIGNATURE,)).fetchone()
            assert row == (None,)
        migrate(database, "p52_09", name)
        with database.admin(name) as admin:
            row = admin.execute("SELECT to_regprocedure(%s)::text", (SIGNATURE,)).fetchone()
            assert row == (SIGNATURE,)


# Batch 5.2 workspace basics: the definer's shape, grants, tenancy with no user and its round trip.
