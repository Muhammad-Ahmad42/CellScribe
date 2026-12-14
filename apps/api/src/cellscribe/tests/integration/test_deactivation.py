from dataclasses import dataclass
from uuid import UUID

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_tools import actions, org_actions, verdict
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

DEACTIVATE = "SELECT core.set_deactivation(:o, :u, :a)"
CHANGE = "SELECT core.change_membership(:w, :u, :r)"
IS_ADMIN = "SELECT core.is_org_admin(:o)"


@dataclass(frozen=True)
class Org:
    id: UUID
    first: UUID
    second: UUID
    owner: UUID
    engineer: UUID
    lead: UUID


def _org(database: Database) -> Org:
    with database.admin() as admin:
        org = seed.organisation(admin)
        first, second = seed.workspace(admin, org), seed.workspace(admin, org)
        owner, engineer, lead = seed.user(admin), seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, owner)
        seed.member(admin, first, engineer)
        seed.member(admin, second, engineer, "viewer")
        seed.member(admin, first, lead, "workspace_admin")
        seed.member(admin, second, lead, "workspace_admin")
    return Org(org, first, second, owner, engineer, lead)


def _deactivate(database: Database, org: Org, person: UUID) -> object:
    return scalar(database, DEACTIVATE, {"o": org.id, "u": person, "a": False}, As(user=org.owner))


def test_a_deactivated_engineer_loses_every_membership_and_read(database: Database) -> None:
    org = _org(database)
    assert _deactivate(database, org, org.engineer) is True
    mine = As(workspace=org.first, user=org.engineer)
    assert scalar(database, "SELECT core.is_member(:w)", {"w": org.first}, mine) is False
    assert scalar(database, "SELECT count(*) FROM core.workspace", who=mine) == 0
    assert scalar(database, "SELECT core.is_in_organisation(:o)", {"o": org.id}, mine) is False
    with database.admin() as admin:
        open_rows = admin.execute(
            "SELECT count(*) FROM core.membership WHERE user_id = %s AND ended_at IS NULL", (org.engineer,)
        ).fetchone()
        assert open_rows == (0,)
        for workspace in (org.first, org.second):
            assert actions(admin, workspace) == ["membership.ended"]
            assert verdict(database, workspace) == (1, 1, None, None)
        assert [step for step, _, _ in org_actions(admin, org.id)] == ["person.deactivated"]
    assert scalar(database, DEACTIVATE, {"o": org.id, "u": org.engineer, "a": True}, As(user=org.owner))
    assert scalar(database, "SELECT core.is_member(:w)", {"w": org.first}, mine) is False


def test_a_deactivated_engineer_cannot_accept_an_invitation(database: Database) -> None:
    org = _org(database)
    with database.admin() as admin:
        email = admin.execute("SELECT email FROM core.app_user WHERE id = %s", (org.engineer,)).fetchone()
        assert email is not None
        _, token = seed.invitation(admin, org.first, str(email[0]), org.owner)
    _deactivate(database, org, org.engineer)
    accept = "SELECT target_id FROM core.accept_invitation(:t)"
    assert refusal(scalar(database, accept, {"t": token}, As(user=org.engineer))) == "CS404"


def test_an_organisation_admin_or_a_last_workspace_admin_is_not_deactivated(database: Database) -> None:
    org = _org(database)
    with database.admin() as admin:
        deputy = seed.user(admin)
        seed.org_admin(admin, org.id, deputy)
    assert refusal(_deactivate(database, org, deputy)) == "CS409"
    assert refusal(_deactivate(database, org, org.lead)) == "CS409"
    assert scalar(
        database, CHANGE, {"w": org.first, "u": org.engineer, "r": "workspace_admin"}, As(user=org.owner)
    )
    assert refusal(_deactivate(database, org, org.lead)) == "CS409"
    with database.admin() as admin:
        marks = admin.execute("SELECT count(*) FROM core.deactivation WHERE organisation_id = %s", (org.id,))
        assert marks.fetchone() == (0,)


def test_a_marked_admin_holds_no_power_and_cannot_reactivate_itself(database: Database) -> None:
    org = _org(database)
    with database.admin() as admin:
        marked = seed.user(admin)
        seed.org_admin(admin, org.id, marked)
        admin.execute(
            "INSERT INTO core.deactivation (organisation_id, user_id) VALUES (%s, %s)", (org.id, marked)
        )
    who = As(user=marked)
    assert scalar(database, IS_ADMIN, {"o": org.id}, who) is False
    params = {"w": org.first, "u": org.engineer, "r": "viewer"}
    assert refusal(scalar(database, CHANGE, params, who)) == "CS403"
    assert refusal(scalar(database, DEACTIVATE, {"o": org.id, "u": org.owner, "a": False}, who)) == "CS403"
    assert refusal(scalar(database, DEACTIVATE, {"o": org.id, "u": marked, "a": True}, who)) == "CS403"
    self_reactivation = {"o": org.id, "u": org.owner, "a": True}
    assert refusal(scalar(database, DEACTIVATE, self_reactivation, As(user=org.owner))) == "CS400"


def test_an_admin_cannot_pull_a_person_of_another_organisation(database: Database) -> None:
    home, away = _org(database), _org(database)
    pull = {"w": away.first, "u": home.engineer, "r": "viewer"}
    assert refusal(scalar(database, CHANGE, pull, As(user=away.owner))) == "CS404"
    read = "SELECT count(*) FROM core.app_user WHERE id = :u"
    assert scalar(database, read, {"u": home.engineer}, As(user=away.owner)) == 0
    assert _deactivate(database, home, home.engineer) is True
    with database.admin() as admin:
        jobs = admin.execute(
            "SELECT payload ->> 'enabled' FROM core.job WHERE kind = 'identity_sync' "
            "AND payload ->> 'user_id' = %s",
            (str(home.engineer),),
        ).fetchall()
    assert jobs == [("false",)]


def test_an_ended_membership_returns_only_by_invitation(database: Database) -> None:
    org = _org(database)
    params = {"w": org.first, "u": org.engineer, "r": None}
    assert scalar(database, CHANGE, params, As(user=org.owner)) is True
    again = {**params, "r": "viewer"}
    assert refusal(scalar(database, CHANGE, again, As(user=org.owner))) == "CS409"
    rows = run(
        database, "SELECT role FROM core.membership WHERE ended_at IS NULL", who=As(workspace=org.first)
    )
    assert rows == [("workspace_admin",)]


# Deactivation ends memberships and powers, never for admins; no admin pulls in another organisation's people.
