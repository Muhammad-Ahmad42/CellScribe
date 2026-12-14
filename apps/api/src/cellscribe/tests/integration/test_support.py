from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Admin, Database

pytestmark = pytest.mark.integration

MEMBERS = "SELECT count(*) FROM core.membership"
CLOSED = (
    "SELECT count(*) FROM core.invitation",
    "SELECT count(*) FROM core.support_grant",
    "SELECT count(*) FROM core.app_user",
)


def _grant(admin: Admin, workspace: UUID, grantee: UUID, window: str, revoked: bool = False) -> None:
    granter = seed.user(admin)
    admin.execute(
        "INSERT INTO core.support_grant (id, workspace_id, grantee_id, granted_by, reason, starts_at, "
        "ends_at, revoked_at) VALUES (%s, %s, %s, %s, 'support ticket 4821', now() - interval '1 hour', "
        "now() + %s::interval, CASE WHEN %s THEN now() END)",
        (uuid7(), workspace, grantee, granter, window, revoked),
    )


def _setup(database: Database) -> tuple[UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        granted, other = seed.workspace(admin, org), seed.workspace(admin, org)
        for workspace in (granted, other):
            seed.member(admin, workspace, seed.user(admin))
        helper = seed.user(admin)
        seed.mark_support(admin, helper)
    return granted, other, helper


def _support(workspace: UUID, user: UUID) -> As:
    return As(login="cs_support", workspace=workspace, user=user)


def test_support_reads_only_with_an_active_grant_for_that_workspace(database: Database) -> None:
    granted, other, helper = _setup(database)
    assert scalar(database, MEMBERS, who=_support(granted, helper)) == 0
    with database.admin() as admin:
        _grant(admin, granted, helper, "2 hours")
    assert scalar(database, MEMBERS, who=_support(granted, helper)) == 1
    assert scalar(database, MEMBERS, who=_support(other, helper)) == 0


@pytest.mark.parametrize(("window", "revoked"), [("-1 minute", False), ("2 hours", True)])
def test_an_expired_or_revoked_grant_shows_nothing(database: Database, window: str, revoked: bool) -> None:
    granted, _, helper = _setup(database)
    with database.admin() as admin:
        _grant(admin, granted, helper, window, revoked)
    assert scalar(database, MEMBERS, who=_support(granted, helper)) == 0


def test_support_writes_nothing_and_reads_no_secrets(database: Database) -> None:
    granted, _, helper = _setup(database)
    with database.admin() as admin:
        _grant(admin, granted, helper, "2 hours")
    who = _support(granted, helper)
    insert = "INSERT INTO core.membership (workspace_id, user_id, role) VALUES (:w, :u, 'viewer')"
    assert refusal(run(database, insert, {"w": granted, "u": helper}, who)) == "42501"
    assert refusal(run(database, "UPDATE core.membership SET role = 'viewer'", who=who)) == "42501"
    for query in CLOSED:
        assert refusal(run(database, query, who=who)) == "42501"


def test_a_member_is_not_support(database: Database) -> None:
    granted, _, _ = _setup(database)
    with database.admin() as admin:
        member = seed.user(admin)
        seed.member(admin, granted, member)
        _grant(admin, granted, member, "2 hours")
    assert scalar(database, MEMBERS, who=_support(granted, member)) == 0


# Support access: read-only, only with an active, unrevoked grant for the workspace, never secrets.
