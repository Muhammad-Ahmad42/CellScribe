import json
from collections.abc import Iterator
from contextlib import contextmanager
from uuid import UUID

import psycopg
import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_hash import Link
from cellscribe.tests.integration.audit_tools import (
    INSERT_EVENT,
    fresh_workspace,
    tamper,
    verdict,
    write_concurrently,
)
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

ROWS = """
SELECT workspace_id::text, seq, to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'), actor, action,
       target, detail::text, prev_hash, hash, at >= lag(at, 1, at) OVER (ORDER BY seq)
  FROM audit.event WHERE workspace_id = %s ORDER BY seq
"""
APP_EVENT = (
    "INSERT INTO audit.event (workspace_id, actor, action, target) "
    "VALUES (%s, 'system', 'load.finished', 'l')"
)
STRANGER_EVENT = (
    "INSERT INTO audit.event (workspace_id, seq, actor, action, target, prev_hash, hash) "
    "VALUES (%s, 1, %s, 'x', 'y', '\\x00', '\\x00')"
)
DETAILS = [
    '{"zeta": 1, "a": 2, "bb": [3, {"é": "ü"}], "price": 1.50, "big": 1e2}',
    '{"text": "tab\\there \\"quoted\\" back\\\\slash\\u0001", "nested": {"y": null, "x": true}}',
    '{"n": -42, "list": [], "obj": {}, "emoji": "\\u2603"}',
    "{}",
]


def _login(database: Database, login: str) -> psycopg.Connection[tuple[object, ...]]:
    url = database.url(login)
    return psycopg.connect(
        host=url.host,
        port=url.port,
        user=url.username,
        password=url.password,
        dbname=url.database,
        options="-c lock_timeout=2s",
    )


@contextmanager
def _holding(database: Database, login: str, keys: list[str]) -> Iterator[None]:
    with _login(database, login) as holder:
        holder.autocommit = True
        for key in keys:
            holder.execute("SELECT pg_advisory_lock(hashtextextended(%s, 0))", (key,))
        yield


def test_advisory_locks_of_other_logins_block_no_audited_write(database: Database) -> None:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        owner, person = seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, owner)
        seed.member(admin, workspace, person)
    keys = [f"event:{workspace}", f"org_event:{org}", "platform_event:platform", f"deactivation:{person}"]
    for login in ("cs_support", "cs_scheduler", "cs_operator"):
        with _holding(database, login, keys), _login(database, "cs_app") as app:
            app.execute("SELECT set_config('app.workspace_id', %s, true)", (str(workspace),))
            app.execute(APP_EVENT, (workspace,))
            app.rollback()
    with _holding(database, "cs_support", keys):
        params = {"o": org, "u": person, "a": False}
        assert scalar(database, "SELECT core.set_deactivation(:o, :u, :a)", params, As(user=owner)) is True


def test_eight_concurrent_writers_keep_one_clean_chain(database: Database) -> None:
    workspace = fresh_workspace(database)
    write_concurrently(database, [workspace], writers=8, count=6)
    assert verdict(database, workspace) == (48, 48, None, None)


def test_the_actor_is_the_session_and_references_must_exist(database: Database) -> None:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        person, owner = seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, owner)
        seed.member(admin, workspace, person)
    who = As(workspace=workspace, user=person)
    params = {"w": workspace, "action": "x.done", "target": "t", "detail": "{}"}
    for forged in (str(uuid7()), "system", "agent:not-a-uuid", f"agent:{uuid7()}"):
        assert refusal(run(database, INSERT_EVENT, {**params, "actor": forged}, who)) == "42501"
    assert run(database, INSERT_EVENT, {**params, "actor": str(person)}, who) == 1
    dangling = (
        "INSERT INTO audit.org_event (organisation_id, actor, action, target, ref_workspace_id, ref_seq) "
        "VALUES (:o, :a, 'support.granted', 'support_grant:x', :w, 424242)"
    )
    org_params = {"o": org, "a": str(owner), "w": workspace}
    assert refusal(run(database, dangling, org_params, As(user=owner))) == "23503"


def test_actor_names_resolve_only_people_of_this_workspace_or_organisation(database: Database) -> None:
    with database.admin() as admin:
        workspace = seed.workspace(admin, seed.organisation(admin))
        member, stranger = seed.user(admin), seed.user(admin)
        seed.member(admin, workspace, member)
        with admin.transaction():
            admin.execute("SET LOCAL session_replication_role = replica")
            admin.execute(STRANGER_EVENT, (workspace, str(stranger)))
    names = "SELECT user_id FROM core.audit_actor_names(CAST(:ids AS uuid[]))"
    assert run(database, names, {"ids": [str(stranger)]}, As(workspace=workspace, user=member)) == []


def test_the_support_mark_goes_on_the_platform_chain(database: Database) -> None:
    with database.admin() as admin:
        person = seed.user(admin)
    count = "SELECT count(*) FROM audit.platform_event WHERE target = %s AND action = %s"
    mark = "SELECT core.set_support_user(:u, :s)"
    operator = As(login="cs_operator")
    assert scalar(database, mark, {"u": person, "s": True}, operator) is True
    assert scalar(database, mark, {"u": person, "s": True}, operator) is False
    assert scalar(database, mark, {"u": person, "s": False}, operator) is True
    with database.admin() as admin:
        for action in ("support.marked", "support.unmarked"):
            assert admin.execute(count, (f"user:{person}", action)).fetchone() == (1,)


def test_a_verifier_outside_the_database_reproduces_every_hash(database: Database) -> None:
    workspace = fresh_workspace(database)
    who = As(workspace=workspace)
    for number in range(12):
        params = {"w": workspace, "actor": "system", "action": "check.ran", "target": f"r:{number}|é"}
        assert run(database, INSERT_EVENT, {**params, "detail": DETAILS[number % len(DETAILS)]}, who) == 1
    with database.admin() as admin:
        rows = admin.execute(ROWS, (workspace,)).fetchall()
    previous = b"\x00"
    for scope, seq, at, actor, action, target, detail, prev, stored, ordered in rows:
        assert isinstance(prev, bytes)
        assert isinstance(stored, bytes)
        assert prev == previous
        link = Link(
            "event",
            str(scope),
            int(str(seq)),
            str(at),
            str(actor),
            str(action),
            str(target),
            str(detail),
            None,
        )
        previous = link.hash_after(previous)
        assert previous == stored, json.dumps([str(seq), str(detail)])
        assert ordered is True
    assert len(rows) == 12


def test_a_cut_tail_is_found_by_the_head(database: Database) -> None:
    workspace = fresh_workspace(database)
    for _ in range(3):
        run(
            database,
            INSERT_EVENT,
            {"w": workspace, "actor": "system", "action": "a", "target": "t", "detail": "{}"},
            As(workspace=workspace),
        )
    with database.admin() as admin:
        tamper(admin, ["DELETE FROM audit.event WHERE workspace_id = :w AND seq = 3"], workspace)
    assert verdict(database, workspace) == (2, 2, 3, "head")
    assert isinstance(workspace, UUID)


# Audit bindings: no advisory-lock stalls, the session's actor, real references, the mark, the hash form.
