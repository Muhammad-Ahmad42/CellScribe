from uuid import UUID, uuid4

import pytest

from cellscribe.tests.integration.calls import As, Refused, run, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.migration_tools import Chain, add_chain

pytestmark = pytest.mark.integration

TABLES = (
    "intake.file_rule_set",
    "intake.file",
    "intake.mail_message",
    "intake.attachment",
    "intake.file_rule",
)
ENQUEUE = "SELECT core.enqueue_job('ingest', CAST(:p AS jsonb), :d, NULL)"
DEFER = "SELECT core.defer_job(:id, :w, :t, :s)"
FUNCTIONS = {
    "job_subjects": {"cs_app"},
    "defer_job": {"cs_app", "cs_scheduler"},
    "purge_message_text": {"cs_scheduler"},
}
COUNT = "SELECT count(*) FROM TABLE WHERE workspace_id = :w"
TOUCH = "UPDATE TABLE SET workspace_id = workspace_id WHERE workspace_id = :w"
COUNT_ADMIN = "SELECT count(*) FROM TABLE WHERE workspace_id = %s"
ROLES = ("cs_app", "cs_support", "cs_scheduler", "cs_operator", "cs_definer", "cs_migrator")


def two_workspaces(database: Database) -> tuple[Chain, Chain]:
    with database.admin() as admin:
        a, b = add_chain(admin), add_chain(admin)
        for chain in (a, b):
            admin.execute("INSERT INTO intake.file_rule_set (workspace_id) VALUES (%s)", (chain.workspace,))
            admin.execute(
                "INSERT INTO intake.file_rule (workspace_id, media_type, max_bytes) "
                "VALUES (%s, 'text/csv', 5000000)",
                (chain.workspace,),
            )
    return a, b


def test_forced_row_security_and_the_tenant_policy(database: Database) -> None:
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
        grants = [
            admin.execute("SELECT has_table_privilege('cs_app', 'intake.file_rule_set', %s)", (p,)).fetchone()
            for p in ("SELECT", "INSERT", "UPDATE", "DELETE")
        ]
        assert grants == [(True,), (True,), (True,), (False,)]


@pytest.mark.parametrize("table", TABLES)
def test_a_workspace_never_reads_or_writes_anothers_rows(database: Database, table: str) -> None:
    a, b = two_workspaces(database)
    as_a = As(workspace=a.workspace)
    assert scalar(database, COUNT.replace("TABLE", table), {"w": b.workspace}, as_a) == 0
    assert scalar(database, COUNT.replace("TABLE", table), {"w": a.workspace}, as_a) == 1
    assert scalar(database, COUNT.replace("TABLE", table), {"w": a.workspace}, As()) == 0
    assert (
        run(
            database,
            TOUCH.replace("TABLE", table),
            {"w": b.workspace},
            as_a,
        )
        == 0
    )
    with database.admin() as admin:
        assert admin.execute(COUNT_ADMIN.replace("TABLE", table), (b.workspace,)).fetchone() == (1,)


def test_inserting_into_another_workspace_is_refused(database: Database) -> None:
    a, b = two_workspaces(database)
    as_a = As(workspace=a.workspace)
    with database.admin() as admin:
        admin.execute("DELETE FROM intake.file_rule_set WHERE workspace_id = %s", (a.workspace,))
    own = run(
        database, "INSERT INTO intake.file_rule_set (workspace_id) VALUES (:w)", {"w": a.workspace}, as_a
    )
    foreign = run(
        database, "INSERT INTO intake.file_rule_set (workspace_id) VALUES (:w)", {"w": b.workspace}, as_a
    )
    assert own == 1
    assert isinstance(foreign, Refused)
    assert foreign.sqlstate == "42501"
    assert run(database, "DELETE FROM intake.file_rule_set", {}, as_a) == Refused("42501")


def job(database: Database, who: UUID, payload: str = "{}") -> int:
    found = scalar(database, ENQUEUE, {"p": payload, "d": uuid4().hex}, As(workspace=who))
    assert isinstance(found, int)
    return found


def test_job_subjects_returns_only_the_current_workspaces_jobs(database: Database) -> None:
    a, b = two_workspaces(database)
    file_id, noise = uuid4(), uuid4()
    payload = f'{{"file_id": "{file_id}", "name": "x", "load_id": "not-a-uuid", "Bad_id": "{noise}"}}'
    mine, theirs = job(database, a.workspace, payload), job(database, b.workspace, payload)
    query = "SELECT id, kind, ids FROM core.job_subjects(CAST(:ids AS bigint[]))"
    found = run(database, query, {"ids": [mine, theirs]}, As(workspace=a.workspace))
    assert found == [(mine, "ingest", {"file_id": str(file_id)})]
    assert run(database, query, {"ids": [theirs]}, As(workspace=a.workspace)) == []
    assert run(database, query, {"ids": [mine, theirs]}, As()) == []
    assert run(database, query, {"ids": list(range(1, 203))}, As(workspace=a.workspace)) == []
    assert isinstance(
        run(database, query, {"ids": [mine]}, As(login="cs_support", workspace=a.workspace)), Refused
    )


def lock(database: Database, job_id: int) -> tuple[str, UUID]:
    token = uuid4()
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET locked_by = 'w1', lock_token = %s, locked_at = now(), attempts = 2 "
            "WHERE id = %s",
            (token, job_id),
        )
    return "w1", token


def state(database: Database, job_id: int) -> tuple[object, ...]:
    with database.admin() as admin:
        row = admin.execute(
            "SELECT attempts, locked_by IS NULL, run_after > now() + interval '30 seconds' "
            "FROM core.job WHERE id = %s",
            (job_id,),
        ).fetchone()
    assert row is not None
    return row


def test_defer_job_touches_only_the_callers_own_locked_job(database: Database) -> None:
    a, b = two_workspaces(database)
    theirs, mine = job(database, b.workspace), job(database, a.workspace)
    their_worker, their_token = lock(database, theirs)
    my_worker, my_token = lock(database, mine)
    as_a = As(workspace=a.workspace)
    before = state(database, theirs)
    assert (
        scalar(database, DEFER, {"id": theirs, "w": their_worker, "t": their_token, "s": 60}, as_a) is False
    )
    assert state(database, theirs) == before
    assert scalar(database, DEFER, {"id": mine, "w": "other", "t": my_token, "s": 60}, as_a) is False
    assert scalar(database, DEFER, {"id": mine, "w": my_worker, "t": uuid4(), "s": 60}, as_a) is False
    assert state(database, mine)[:2] == (2, False)
    assert scalar(database, DEFER, {"id": mine, "w": my_worker, "t": my_token, "s": 60}, as_a) is True
    assert state(database, mine) == (1, True, True)
    assert scalar(database, DEFER, {"id": mine, "w": my_worker, "t": my_token, "s": 60}, as_a) is False


def test_the_grants_and_definer_settings_of_the_new_functions(database: Database) -> None:
    with database.admin() as admin:
        for name, allowed in FUNCTIONS.items():
            row = admin.execute(
                "SELECT pg_get_userbyid(proowner), prosecdef, proconfig, proacl::text, oid "
                "FROM pg_proc WHERE proname = %s",
                (name,),
            ).fetchone()
            assert row is not None, name
            owner, definer, config, acl, oid = row
            assert (owner, definer) == ("cs_definer", True), name
            assert config == ["search_path=pg_catalog, core, pg_temp"], name
            assert not [e for e in str(acl).strip("{}").split(",") if e.startswith("=")], name
            granted = {
                r
                for r in ROLES
                if admin.execute("SELECT has_function_privilege(%s, %s, 'EXECUTE')", (r, oid)).fetchone()
                == (True,)
            }
            assert granted - {"cs_definer"} == allowed, (name, granted)


# Batch 5.1 tenancy: forced row security, cross-workspace refusals, job_subjects, defer_job, grants, purge.
