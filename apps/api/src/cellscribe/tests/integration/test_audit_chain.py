import psycopg
import pytest

from cellscribe.tests.integration.audit_tools import (
    INSERT_EVENT,
    as_owner,
    fresh_workspace,
    tamper,
    verdict,
    write_concurrently,
    write_events,
)
from cellscribe.tests.integration.calls import As, refusal, run
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

TAMPERING = {
    "changed": (
        ["UPDATE audit.event SET target = 'report:forged' WHERE workspace_id = :w AND seq = 3"],
        (3, "hash"),
    ),
    "deleted": (["DELETE FROM audit.event WHERE workspace_id = :w AND seq = 3"], (3, "missing")),
    "reordered": (
        [
            "UPDATE audit.event SET seq = -2 WHERE workspace_id = :w AND seq = 2",
            "UPDATE audit.event SET seq = 2 WHERE workspace_id = :w AND seq = 3",
            "UPDATE audit.event SET seq = 3 WHERE workspace_id = :w AND seq = -2",
        ],
        (2, "link"),
    ),
    "rehashed": (
        [
            "UPDATE audit.event SET target = 'report:forged', hash = audit.link_hash(prev_hash, 'event', "
            "workspace_id::text, seq, at, actor, action, 'report:forged', detail, NULL) "
            "WHERE workspace_id = :w AND seq = 3",
        ],
        (4, "link"),
    ),
}


def test_a_run_of_mixed_events_verifies_and_hashes_each_link(database: Database) -> None:
    workspace = fresh_workspace(database)
    write_events(database, workspace, 6)
    write_events(database, workspace, 3, actor="agent:019a0000-0000-7000-8000-000000000009")
    assert verdict(database, workspace) == (9, 9, None, None)
    rows = run(
        database,
        "SELECT seq, prev_hash = lag(hash, 1, decode('00', 'hex')) OVER (ORDER BY seq), length(hash) "
        "FROM audit.event ORDER BY seq",
        who=As(workspace=workspace),
    )
    assert rows == [(seq, True, 32) for seq in range(1, 10)]


def test_the_caller_cannot_choose_the_position_time_or_hash(database: Database) -> None:
    workspace = fresh_workspace(database)
    forged = (
        "INSERT INTO audit.event (workspace_id, seq, at, actor, action, target, prev_hash, hash) "
        "VALUES (:w, 99, '2001-01-01', 'system', 'x', 'y', '\\x01', '\\x02') RETURNING seq, at > now() - "
        "interval '1 minute', hash <> '\\x02'"
    )
    assert run(database, forged, {"w": workspace}, As(workspace=workspace)) == [(1, True, True)]


@pytest.mark.parametrize("kind", list(TAMPERING))
def test_tampering_by_the_superuser_is_detected(database: Database, kind: str) -> None:
    workspace = fresh_workspace(database)
    write_events(database, workspace, 5)
    assert verdict(database, workspace)[2:] == (None, None)
    statements, expected = TAMPERING[kind]
    with database.admin() as admin:
        tamper(admin, statements, workspace)
    assert verdict(database, workspace)[2:] == expected


def test_a_plain_superuser_update_delete_or_truncate_is_refused(database: Database) -> None:
    workspace = fresh_workspace(database)
    write_events(database, workspace, 2)
    with database.admin() as admin:
        for statement in (
            "UPDATE audit.event SET target = 'x' WHERE workspace_id = %s",
            "DELETE FROM audit.event WHERE workspace_id = %s",
        ):
            with pytest.raises(psycopg.errors.InsufficientPrivilege, match="audit-append-only"):
                admin.execute(statement, (workspace,))
        with pytest.raises(psycopg.errors.InsufficientPrivilege, match="audit-append-only"):
            admin.execute("TRUNCATE audit.org_event")
    assert verdict(database, workspace) == (2, 2, None, None)


OWNER_ATTEMPTS = [
    f"{verb} audit.{table}{tail}"
    for table in ("event", "org_event", "platform_event")
    for verb, tail in (("UPDATE", " SET target = 'x'"), ("DELETE FROM", ""), ("TRUNCATE", ""))
]


@pytest.mark.parametrize("statement", OWNER_ATTEMPTS)
def test_the_owner_cannot_rewrite_history(database: Database, statement: str) -> None:
    assert as_owner(database, statement) == "42501"


def test_the_application_cannot_update_delete_or_write_another_chain(database: Database) -> None:
    mine, other = fresh_workspace(database), fresh_workspace(database)
    write_events(database, mine, 1)
    who = As(workspace=mine)
    assert refusal(run(database, "UPDATE audit.event SET target = 'x'", who=who)) == "42501"
    assert refusal(run(database, "DELETE FROM audit.event", who=who)) == "42501"
    params = {"w": other, "actor": "system", "action": "a", "target": "t", "detail": "{}"}
    assert refusal(run(database, INSERT_EVENT, params, who)) == "42501"
    assert refusal(run(database, "SELECT count(*) FROM audit.platform_event", who=who)) == "42501"


def test_two_workspaces_chains_never_interfere_under_concurrent_inserts(database: Database) -> None:
    first, second = fresh_workspace(database), fresh_workspace(database)
    write_concurrently(database, [first, second], writers=4, count=12)
    assert verdict(database, first) == (48, 48, None, None)
    assert verdict(database, second) == (48, 48, None, None)
    with database.admin() as admin:
        tamper(admin, ["UPDATE audit.event SET actor = 'forged' WHERE workspace_id = :w AND seq = 7"], first)
    assert verdict(database, first)[2:] == (7, "hash")
    assert verdict(database, second) == (48, 48, None, None)


def test_verification_needs_a_workspace(database: Database) -> None:
    assert refusal(run(database, "SELECT * FROM audit.verify_chain()")) == "CS400"


# The workspace audit chain: links, forced position and time, tamper detection, append-only, concurrency.
