from uuid import UUID

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_tools import actions, as_owner, org_actions, verdict
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.samples import sample_row
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

OPERATOR, SCHEDULER = As(login="cs_operator"), As(login="cs_scheduler")
HELD = "kpi.cell_day_2014_03"
VERIFY_ORG = "SELECT checked, broken_at FROM audit.verify_org_chain(:o)"


def _organisation(database: Database) -> tuple[UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        boss = seed.user(admin)
        seed.org_admin(admin, org, boss)
    return org, workspace, boss


def test_provisioning_opens_the_organisation_chain(database: Database) -> None:
    org = scalar(database, "SELECT core.provision_organisation('Northwind', 'f@example.com')", who=OPERATOR)
    assert isinstance(org, UUID)
    with database.admin() as admin:
        assert org_actions(admin, org) == [
            ("organisation.provisioned", None, None),
            ("invitation.created", None, None),
        ]
        boss = seed.user(admin)
        seed.org_admin(admin, org, boss)
    assert run(database, VERIFY_ORG, {"o": org}, As(user=boss)) == [(2, None)]
    assert refusal(run(database, VERIFY_ORG, {"o": org}, As(user=uuid7()))) == "CS403"


def test_membership_changes_go_on_the_workspace_chain_with_a_reference(database: Database) -> None:
    org, workspace, boss = _organisation(database)
    with database.admin() as admin:
        person = seed.user(admin)
        seed.member(admin, seed.workspace(admin, org), person)
    who = As(user=boss)
    assert scalar(database, "SELECT core.assign_workspace_admin(:w, :u)", {"w": workspace, "u": boss}, who)
    change = "SELECT core.change_membership(:w, :u, :r)"
    assert scalar(database, change, {"w": workspace, "u": person, "r": "viewer"}, who) is True
    assert scalar(database, change, {"w": workspace, "u": person, "r": "viewer"}, who) is False
    assert scalar(database, change, {"w": workspace, "u": person, "r": None}, who) is True
    steps = ["membership.admin_assigned", "membership.changed", "membership.ended"]
    with database.admin() as admin:
        assert actions(admin, workspace) == steps
        assert org_actions(admin, org) == [(step, workspace, seq) for seq, step in enumerate(steps, 1)]
    assert verdict(database, workspace) == (3, 3, None, None)
    assert run(database, VERIFY_ORG, {"o": org}, who) == [(3, None)]


def test_accepting_an_invitation_is_audited_and_previewed_before(database: Database) -> None:
    org, workspace, boss = _organisation(database)
    email = f"{uuid7()}@example.com"
    with database.admin() as admin:
        invitation, token = seed.invitation(admin, workspace, email, boss)
        _, expired = seed.invitation(admin, workspace, f"x{email}", boss, "-1 hour")
        joiner = seed.user(admin, email=email)
        name = f"Person {boss}"
    preview = "SELECT state, role, email, inviter_name FROM core.invitation_preview(:t)"
    assert run(database, preview, {"t": token}) == [("valid", "reviewer", email, name)]
    assert run(database, preview, {"t": expired}) == [("expired", "reviewer", f"x{email}", name)]
    assert run(database, preview, {"t": "nothing"}) == [("invalid", None, None, None)]
    scalar(database, "SELECT core.accept_invitation(:t)", {"t": token}, As(user=joiner))
    assert run(database, preview, {"t": token}) == [("used", "reviewer", email, name)]
    with database.admin() as admin:
        assert actions(admin, workspace) == ["invitation.accepted"]
        assert org_actions(admin, org) == [("invitation.accepted", workspace, 1)]
    inviter = "SELECT core.inviter_name(:i)"
    assert scalar(database, inviter, {"i": invitation}, As(workspace=workspace, user=joiner)) == name
    assert scalar(database, inviter, {"i": invitation}, As(user=boss)) == name
    assert scalar(database, inviter, {"i": invitation}) is None
    assert scalar(database, inviter, {"i": invitation}, As(workspace=_organisation(database)[1])) is None


def test_organisation_memberships_page_and_count_for_admins_only(database: Database) -> None:
    org, workspace, boss = _organisation(database)
    with database.admin() as admin:
        empty = seed.workspace(admin, org)
        people = [seed.user(admin) for _ in range(3)]
        for person in people:
            seed.member(admin, workspace, person)
        admin.execute("UPDATE core.membership SET ended_at = now() WHERE user_id = %s", (people[0],))
    page = "SELECT workspace_id, user_id FROM core.org_memberships(:o, :c)"
    first = run(database, page, {"o": org, "c": None}, As(user=boss))
    assert isinstance(first, list)
    assert sorted(user for _, user in first) == sorted(people[1:])
    cursor = f"{first[0][0]}/{first[0][1]}"
    assert run(database, page, {"o": org, "c": cursor}, As(user=boss)) == first[1:]
    assert refusal(run(database, page, {"o": org, "c": "nonsense"}, As(user=boss))) == "CS400"
    assert refusal(run(database, page, {"o": org, "c": None}, As(user=people[1]))) == "CS403"
    counts = "SELECT workspace_id, members FROM core.org_memberships_counts(:o)"
    found = run(database, counts, {"o": org}, As(user=boss))
    assert isinstance(found, list)
    assert sorted(found, key=str) == sorted([(workspace, 2), (empty, 0)], key=str)


def test_partition_drops_honour_holds_and_go_on_the_platform_chain(database: Database) -> None:
    as_owner(
        database,
        f"CREATE TABLE {HELD} PARTITION OF kpi.cell_day FOR VALUES FROM "
        "('2014-03-01 00:00+00') TO ('2014-04-01 00:00+00')",
    )
    _, workspace, _ = _organisation(database)
    with database.admin() as admin:
        row = sample_row(admin, "kpi.cell_day", workspace)
        row.values["period_start"] = "2014-03-10T00:00:00+00:00"
        seed_row(admin, row)
        admin.execute(
            "UPDATE core.workspace SET settings = '{\"retention_hold\": true}' WHERE id = %s", (workspace,)
        )
    assert scalar(database, "SELECT core.drop_expired_partitions()", who=SCHEDULER) == 0
    with database.admin() as admin:
        admin.execute("UPDATE core.workspace SET settings = '{}' WHERE id = %s", (workspace,))
    assert scalar(database, "SELECT core.drop_expired_partitions()", who=SCHEDULER) == 1
    with database.admin() as admin:
        last = admin.execute(
            "SELECT action, target, detail -> 'workspaces' ->> 0 FROM audit.platform_event "
            "ORDER BY seq DESC LIMIT 1"
        ).fetchone()
    assert last == ("partition.dropped", HELD, str(workspace))
    assert run(database, "SELECT broken_at FROM audit.verify_platform_chain()", who=SCHEDULER) == [(None,)]
    assert refusal(run(database, "SELECT * FROM audit.verify_platform_chain()")) == "42501"


def test_an_organisation_email_goes_on_its_chain(database: Database) -> None:
    org, _, _ = _organisation(database)
    record = "SELECT delivery.record_org_outbound(:o, 'M2', 'a@example.com', 'Hello', NULL)"
    assert isinstance(scalar(database, record, {"o": org}, SCHEDULER), UUID)
    with database.admin() as admin:
        assert org_actions(admin, org) == [("outbound.queued", None, None)]


# Part 1 and 2 hooks, now audited: provisioning, memberships, invitations, organisation pages, partitions.
