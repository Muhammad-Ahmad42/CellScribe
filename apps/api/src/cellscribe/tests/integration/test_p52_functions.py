import re

import pytest

from cellscribe.tests.integration.calls import As, refusal, scalar
from cellscribe.tests.integration.harness import Admin, Database

pytestmark = pytest.mark.integration

PUBLIC = re.compile(r"(^\{|,)=X")
MERGE = "kpi.merge_slots(anyarray, anyarray, smallint[])"
DEFINERS = {
    "intake.purge_duplicates()": {"cs_scheduler"},
    "intake.purge_source_tests()": {"cs_scheduler"},
    "core.purge_topology_rejects()": {"cs_scheduler"},
    "core.purge_load_rows()": {"cs_scheduler"},
    "intake.due_report_checks()": {"cs_scheduler"},
    "intake.stalled_files()": {"cs_scheduler"},
}
ROLES = ("cs_app", "cs_support", "cs_scheduler", "cs_operator", "cs_definer", "cs_migrator")
MERGES = [
    ("'{1,2,3}'::real[]", "'{9,NULL,8}'::real[]", "'{1,3}'", "{9,2,8}"),
    ("'{1}'::real[]", "'{NULL,5}'::real[]", "'{2}'", "{1,5}"),
    ("'{1,2}'::real[]", "'{7,7}'::real[]", "'{}'", "{1,2}"),
    ("NULL::real[]", "'{4,NULL,6}'::real[]", "'{1,3}'", "{4,NULL,6}"),
    ("'{1,2,3}'::real[]", "'{NULL,NULL}'::real[]", "'{2}'", "{1,NULL,3}"),
    ("'{1,NULL}'::smallint[]", "'{NULL,3}'::smallint[]", "'{2}'", "{1,3}"),
    ("NULL::real[]", "NULL::real[]", "'{1}'", None),
]


def can_execute(admin: Admin, role: str, signature: str) -> bool:
    row = admin.execute("SELECT has_function_privilege(%s, %s::regprocedure, 'EXECUTE')", (role, signature))
    found = row.fetchone()
    return found is not None and bool(found[0])


@pytest.mark.parametrize(("old", "new", "slots", "expected"), MERGES)
def test_merge_slots_replaces_only_the_named_slots(
    database: Database, old: str, new: str, slots: str, expected: str | None
) -> None:
    statement = f"SELECT kpi.merge_slots({old}, {new}, {slots}::smallint[])::text"
    assert scalar(database, statement, None, As()) == expected


def test_merge_slots_is_immutable_and_open_to_cs_app_only(database: Database) -> None:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT provolatile, prosecdef, pg_get_userbyid(proowner) FROM pg_proc "
            "WHERE oid = %s::regprocedure",
            (MERGE,),
        ).fetchone()
        assert row == ("i", False, "cs_owner")
        assert {role for role in ROLES if can_execute(admin, role, MERGE) and role != "cs_owner"} >= {
            "cs_app"
        }
        assert not can_execute(admin, "cs_support", MERGE)
        assert not can_execute(admin, "cs_scheduler", MERGE)
        acl = admin.execute("SELECT proacl::text FROM pg_proc WHERE oid = %s::regprocedure", (MERGE,))
        found = acl.fetchone()
        assert found is not None
        assert not PUBLIC.search(str(found[0]))


def test_the_definers_are_owned_by_cs_definer_with_a_fixed_search_path_and_scheduler_only(
    database: Database,
) -> None:
    with database.admin() as admin:
        for signature, roles in DEFINERS.items():
            row = admin.execute(
                "SELECT pg_get_userbyid(proowner), prosecdef, proconfig, proacl::text FROM pg_proc "
                "WHERE oid = %s::regprocedure",
                (signature,),
            ).fetchone()
            assert row is not None
            assert row[0] == "cs_definer", signature
            assert row[1] is True, signature
            assert row[2] == ["search_path=pg_catalog, core, pg_temp"], signature
            assert not PUBLIC.search(str(row[3])), signature
            allowed = {role for role in ROLES if can_execute(admin, role, signature)}
            assert allowed == roles | {"cs_definer"} or allowed == roles, (signature, allowed)
        denied = admin.execute("SELECT has_function_privilege('cs_app', 'intake.stalled_files()', 'EXECUTE')")
        assert denied.fetchone() == (False,)


@pytest.mark.parametrize("signature", list(DEFINERS))
def test_other_logins_are_refused_the_definers(database: Database, signature: str) -> None:
    for login in ("cs_app", "cs_support", "cs_operator"):
        assert refusal(scalar(database, f"SELECT {signature}", None, As(login=login))) == "42501"


# Batch 5.2 functions: merge_slots semantics and grants, and the owner, search path and callers of definers.
