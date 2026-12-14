from collections.abc import Iterator
from datetime import datetime
from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version

pytestmark = pytest.mark.integration

OWNERS = ("core.org_memberships(uuid, text, uuid)", "core.find_membership(uuid, uuid)")
SHAPES = (
    "SELECT p.prosecdef, pg_get_userbyid(p.proowner), p.proconfig::text "
    "FROM pg_proc p WHERE p.oid = %s::regprocedure"
)


def _world(database: Database) -> tuple[UUID, UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        boss, person = seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, boss)
        seed.member(admin, workspace, person)
    return org, workspace, boss, person


def test_memberships_carry_started_at(database: Database) -> None:
    org, _workspace, boss, person = _world(database)
    rows = run(
        database, "SELECT user_id, started_at FROM core.org_memberships(:o, NULL)", {"o": org}, As(user=boss)
    )
    assert isinstance(rows, list)
    assert rows[0][0] == person
    assert isinstance(rows[0][1], datetime)
    mid = scalar(database, "SELECT id FROM core.org_memberships(:o, NULL)", {"o": org}, As(user=boss))
    found = run(
        database,
        "SELECT started_at, ended_at FROM core.find_membership(:o, :i)",
        {"o": org, "i": mid},
        As(user=boss),
    )
    assert isinstance(found, list)
    assert found[0][0] == rows[0][1]
    assert found[0][1] is None
    assert (
        refusal(
            run(database, "SELECT * FROM core.find_membership(:o, :i)", {"o": org, "i": mid}, As(user=person))
        )
        == "CS403"
    )


def test_invitations_carry_sender_dates_and_workspace_name(database: Database) -> None:
    org, workspace, boss, _ = _world(database)
    with database.admin() as admin:
        seed.invitation(admin, workspace, "a@example.com", boss)
        admin.execute(
            "INSERT INTO core.invitation (id, kind, organisation_id, email, invited_by, token_hash, "
            "expires_at) "
            "VALUES (%s, 'organisation_admin', %s, 'b@example.com', NULL, '\\x01', now() + interval '1 day')",
            (uuid7(), org),
        )
        admin.execute("UPDATE core.invitation SET revoked_at = now() WHERE email = 'a@example.com'")
    sql = (
        "SELECT email, workspace_id, workspace_name, invited_by, invited_by_name, accepted_at, "
        "revoked_at, state "
        "FROM core.org_invitations_page(:o, NULL, 50)"
    )
    rows = run(database, sql, {"o": org}, As(user=boss))
    assert isinstance(rows, list)
    by_email = {r[0]: r for r in rows}
    member, admin_row = by_email["a@example.com"], by_email["b@example.com"]
    assert member[1] == workspace
    assert str(member[2]).startswith("Workspace ")
    assert member[3] == boss
    assert str(member[4]).startswith("Person ")
    assert member[5] is None
    assert member[6] is not None
    assert member[7] == "withdrawn"
    assert admin_row[1:4] == (None, None, None)
    assert admin_row[7] == "open"
    assert refusal(run(database, sql, {"o": org}, As(user=uuid7()))) == "CS403"


def test_support_grants_carry_the_organisation(database: Database) -> None:
    org, workspace, boss, person = _world(database)
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO core.support_grant (id, workspace_id, grantee_id, granted_by, reason, ends_at) "
            "VALUES (%s, %s, %s, %s, 'looking at a fault', now() + interval '1 day')",
            (uuid7(), workspace, person, boss),
        )
    rows = run(
        database, "SELECT organisation_id, workspace_id FROM core.my_support_grants()", {}, As(user=person)
    )
    assert rows == [(org, workspace)]


def test_users_page_lists_approver_duties_by_workspace(database: Database) -> None:
    org, workspace, boss, person = _world(database)
    with database.admin() as admin:
        for kind in ("report", "note"):
            admin.execute(
                "INSERT INTO workflow.approver_assignment (id, workspace_id, subject_type, user_id) "
                "VALUES (%s, %s, %s, %s)",
                (uuid7(), workspace, kind, person),
            )
    sql = "SELECT user_id, approver_duties FROM core.org_users_page(:o, NULL, 50)"
    rows = run(database, sql, {"o": org}, As(user=boss))
    assert isinstance(rows, list)
    duties = {r[0]: r[1] for r in rows}
    assert duties[person] == [
        {
            "workspace_id": str(workspace),
            "workspace_name": duties[person][0]["workspace_name"],
            "item_types": ["note", "report"],
        }
    ]
    assert duties[boss] == []


def test_update_organisation_stores_kind_and_country_and_round_trips(database: Database) -> None:
    org, _, boss, person = _world(database)
    call = "SELECT core.update_organisation(:o, :n, :k, :c, :v)"
    assert scalar(database, call, {"o": org, "n": None, "k": "msp", "c": "SA", "v": 1}, As(user=boss)) == 2
    assert scalar(database, call, {"o": org, "n": None, "k": None, "c": None, "v": 1}, As(user=boss)) is None
    assert (
        scalar(database, call, {"o": org, "n": "New name", "k": None, "c": None, "v": 2}, As(user=boss)) == 3
    )
    with database.admin() as admin:
        row = admin.execute(
            "SELECT name, kind, country FROM core.organisation WHERE id = %s", (org,)
        ).fetchone()
    assert row == ("New name", "msp", "SA")
    for name, kind, country in ((None, "other", None), (None, None, "sa"), ("x", None, None)):
        params = {"o": org, "n": name, "k": kind, "c": country, "v": 3}
        assert refusal(run(database, call, params, As(user=boss))) == "CS400"
    assert (
        refusal(run(database, call, {"o": org, "n": None, "k": "msp", "c": None, "v": 3}, As(user=person)))
        == "CS403"
    )


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p58_12_scratch") as name:
        yield name


def test_p58_12_applies_rolls_back_and_applies_again(database: Database, scratch: str) -> None:
    migrate(database, "p58_11", scratch)
    migrate(database, "p58_12", scratch)
    with database.admin(scratch) as admin:
        for signature in (
            *OWNERS,
            "core.my_support_grants()",
            "core.update_organisation(uuid, text, text, text, integer)",
        ):
            assert admin.execute(SHAPES, (signature,)).fetchone() == (
                True,
                "cs_definer",
                '{"search_path=pg_catalog, core, pg_temp"}',
            )
    rollback(database, "p58_11", scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == "p58_11"
        assert admin.execute(
            "SELECT 'core.update_organisation(uuid, text, integer)'::regprocedure IS NOT NULL"
        ).fetchone() == (True,)
    migrate(database, "p58_12", scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == "p58_12"


# Tests of p58_12: the definers' new columns, the organisation update, and the step's apply and roll back.
