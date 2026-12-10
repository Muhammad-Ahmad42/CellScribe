from uuid import UUID

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

CHANGE = "SELECT core.change_membership(:w, :u, :r)"
ASSIGN = "SELECT core.assign_workspace_admin(:w, :u)"
SUBJECT = "SELECT core.user_id_for_subject(:i, :s, :e, :v, :n)"


def _organisation(database: Database) -> tuple[UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        boss = seed.user(admin)
        seed.org_admin(admin, org, boss)
    return org, workspace, boss


def _colleague(database: Database, organisation: UUID) -> UUID:
    with database.admin() as admin:
        person = seed.user(admin)
        seed.member(admin, seed.workspace(admin, organisation), person)
    return person


def test_only_an_organisation_admin_changes_memberships(database: Database) -> None:
    org, workspace, boss = _organisation(database)
    person = _colleague(database, org)
    with database.admin() as admin:
        stranger = seed.user(admin)
    params = {"w": workspace, "u": person, "r": "viewer"}
    assert refusal(scalar(database, CHANGE, params, As(user=stranger))) == "CS403"
    assert scalar(database, CHANGE, params, As(user=boss)) is True
    assert scalar(database, CHANGE, params, As(user=boss)) is False
    assert scalar(database, CHANGE, {**params, "r": "engineer"}, As(user=boss)) is True
    assert scalar(database, CHANGE, {**params, "r": None}, As(user=boss)) is True
    ended = run(
        database, "SELECT ended_at IS NOT NULL, version FROM core.membership", who=As(workspace=workspace)
    )
    assert ended == [(True, 3)]


def test_the_last_workspace_admin_cannot_leave(database: Database) -> None:
    org, workspace, boss = _organisation(database)
    first, second = _colleague(database, org), _colleague(database, org)
    assert scalar(database, ASSIGN, {"w": workspace, "u": first}, As(user=boss)) is True
    demote = {"w": workspace, "u": first, "r": "viewer"}
    assert refusal(scalar(database, CHANGE, demote, As(user=boss))) == "CS409"
    assert refusal(scalar(database, CHANGE, {**demote, "r": None}, As(user=boss))) == "CS409"
    assert scalar(database, ASSIGN, {"w": workspace, "u": second}, As(user=boss)) is True
    assert scalar(database, CHANGE, demote, As(user=boss)) is True


def test_member_names_cover_current_and_past_members_only_here(database: Database) -> None:
    org, workspace, boss = _organisation(database)
    with database.admin() as admin:
        other = seed.workspace(admin, org)
        current, past, elsewhere = seed.user(admin), seed.user(admin), seed.user(admin)
        seed.member(admin, workspace, current)
        seed.member(admin, workspace, past)
        seed.member(admin, other, elsewhere)
    scalar(database, CHANGE, {"w": workspace, "u": past, "r": None}, As(user=boss))
    names = run(database, "SELECT user_id FROM core.member_names()", who=As(workspace=workspace))
    assert isinstance(names, list)
    assert {row[0] for row in names} == {current, past}
    assert run(database, "SELECT user_id FROM core.member_names()") == []


def test_a_support_user_holds_no_membership(database: Database) -> None:
    _, workspace, boss = _organisation(database)
    with database.admin() as admin:
        helper, member = seed.user(admin), seed.user(admin)
        seed.member(admin, workspace, member)
    operator = As(login="cs_operator")
    mark = "SELECT core.set_support_user(:u, true)"
    assert scalar(database, mark, {"u": helper}, operator) is True
    assert refusal(scalar(database, ASSIGN, {"w": workspace, "u": helper}, As(user=boss))) == "CS404"
    assert refusal(scalar(database, mark, {"u": member}, operator)) == "CS409"


def test_a_subject_maps_to_one_user_and_keeps_the_verified_flag(database: Database) -> None:
    params = {"i": "https://id.test", "s": "subject-1", "e": "first@example.com", "v": False, "n": "First"}
    first = scalar(database, SUBJECT, params)
    again = scalar(database, SUBJECT, {**params, "e": "first@example.org", "v": True, "n": "Changed"})
    assert isinstance(first, UUID)
    assert first == again
    seen = run(database, "SELECT email, email_verified, display_name FROM core.app_user", who=As(user=first))
    assert seen == [("first@example.org", True, "First")]
    assert refusal(scalar(database, SUBJECT, {**params, "s": ""})) == "CS400"


# Membership functions: organisation admins only, never the last admin, names only, no support members.
