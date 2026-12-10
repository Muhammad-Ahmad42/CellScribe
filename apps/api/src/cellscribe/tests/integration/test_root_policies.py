from uuid import UUID

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, run
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration


def _ids(database: Database, statement: str, user: UUID | None) -> set[object]:
    found = run(database, statement, who=As(user=user))
    assert isinstance(found, list)
    return {row[0] for row in found}


def test_root_rows_follow_membership_and_organisation_admin(database: Database) -> None:
    with database.admin() as admin:
        org, other_org = seed.organisation(admin), seed.organisation(admin)
        mine, theirs = seed.workspace(admin, org), seed.workspace(admin, other_org)
        member, boss, stranger, ended = (seed.user(admin) for _ in range(4))
        seed.member(admin, mine, member)
        seed.member(admin, mine, ended)
        admin.execute("UPDATE core.membership SET ended_at = now() WHERE user_id = %s", (ended,))
        seed.org_admin(admin, org, boss)
        seed.member(admin, theirs, stranger)
    workspaces = "SELECT id FROM core.workspace"
    organisations = "SELECT id FROM core.organisation"
    users = "SELECT id FROM core.app_user"
    assert _ids(database, workspaces, member) == {mine}
    assert _ids(database, workspaces, boss) == {mine}
    assert _ids(database, workspaces, ended) == set()
    assert _ids(database, workspaces, None) == set()
    assert _ids(database, organisations, member) == {org}
    assert _ids(database, organisations, stranger) == {other_org}
    assert _ids(database, users, member) == {member}
    assert _ids(database, users, boss) == {boss, member}
    assert _ids(database, "SELECT user_id FROM core.org_admin", member) == set()
    assert _ids(database, "SELECT user_id FROM core.org_admin", boss) == {boss}


# Root and organisation policies: workspaces, organisations, users and admins as ADR 0007 B3 sets them.
