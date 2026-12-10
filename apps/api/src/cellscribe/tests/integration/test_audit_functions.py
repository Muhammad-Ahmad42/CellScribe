from uuid import UUID

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_tools import actions, org_actions, verdict
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Database

pytestmark = pytest.mark.integration

GRANT = "SELECT core.grant_support(:w, :g, now() + CAST(:for AS interval), :r)"
END = "SELECT core.grant_support(:w, :g, NULL, NULL)"
RETRY = "SELECT core.retry_job(:i)"
DEACTIVATE = "SELECT core.set_deactivation(:o, :u, :a)"


def _team(database: Database) -> tuple[UUID, UUID, UUID, UUID, UUID]:
    with database.admin() as admin:
        org = seed.organisation(admin)
        workspace = seed.workspace(admin, org)
        boss, engineer, helper = seed.user(admin), seed.user(admin), seed.user(admin)
        seed.member(admin, workspace, boss, "workspace_admin")
        seed.member(admin, workspace, engineer)
        seed.mark_support(admin, helper)
    return org, workspace, boss, engineer, helper


def _failed_job(database: Database, workspace: UUID, state: str = "failed_at") -> int:
    with database.admin() as admin:
        row = admin.execute(
            "INSERT INTO core.job (workspace_id, kind, payload, attempts, " + state + ", last_error) "
            "VALUES (%s, 'ingest', '{}', 5, now(), 'parser broke') RETURNING id",
            (workspace,),
        ).fetchone()
    assert row is not None
    return int(str(row[0]))


def test_a_retry_takes_a_failed_job_of_this_workspace_only_and_is_audited(database: Database) -> None:
    _, workspace, boss, _, _ = _team(database)
    _, other, _, _, _ = _team(database)
    mine, theirs = _failed_job(database, workspace), _failed_job(database, other)
    done = _failed_job(database, workspace, "done_at")
    who = As(workspace=workspace, user=boss)
    assert scalar(database, RETRY, {"i": theirs}, who) is False
    assert scalar(database, RETRY, {"i": done}, who) is False
    assert scalar(database, RETRY, {"i": mine}, who) is True
    assert scalar(database, RETRY, {"i": mine}, who) is False
    with database.admin() as admin:
        row = admin.execute(
            "SELECT attempts, retries, failed_at, last_error FROM core.job WHERE id = %s", (mine,)
        ).fetchone()
        assert row == (0, 1, None, None)
        assert actions(admin, workspace) == ["job.retried"]
        assert actions(admin, other) == []
    assert verdict(database, workspace) == (1, 1, None, None)


def test_support_grants_keep_to_seven_days_and_go_on_both_chains(database: Database) -> None:
    org, workspace, boss, engineer, helper = _team(database)
    params = {"w": workspace, "g": helper, "for": "24 hours", "r": "Check the 17 Nov file"}
    admin_ctx, engineer_ctx = As(workspace=workspace, user=boss), As(workspace=workspace, user=engineer)
    assert refusal(scalar(database, GRANT, params, engineer_ctx)) == "CS403"
    assert refusal(scalar(database, GRANT, params, As(user=boss))) == "CS403"
    assert refusal(scalar(database, GRANT, {**params, "for": "8 days"}, admin_ctx)) == "CS400"
    assert refusal(scalar(database, GRANT, {**params, "g": engineer}, admin_ctx)) == "CS400"
    assert isinstance(scalar(database, GRANT, params, admin_ctx), UUID)
    assert refusal(scalar(database, GRANT, params, admin_ctx)) == "CS409"
    assert refusal(scalar(database, GRANT, {**params, "for": "1 hour", "r": None}, admin_ctx)) == "CS400"
    assert isinstance(scalar(database, GRANT, {**params, "for": "7 days", "r": None}, admin_ctx), UUID)
    assert isinstance(scalar(database, END, params, admin_ctx), UUID)
    assert refusal(scalar(database, END, params, admin_ctx)) == "CS409"
    with database.admin() as admin:
        steps = ["support.granted", "support.extended", "support.ended"]
        assert actions(admin, workspace) == steps
        assert org_actions(admin, org) == [(step, workspace, seq) for seq, step in enumerate(steps, 1)]
    assert verdict(database, workspace) == (3, 3, None, None)


def test_support_records_its_reads_only_under_an_active_grant(database: Database) -> None:
    _, workspace, boss, _, helper = _team(database)
    record = "SELECT audit.record('support.read', 'report:1', CAST('{}' AS jsonb))"
    support = As(login="cs_support", workspace=workspace, user=helper)
    assert refusal(scalar(database, record, who=support)) == "CS403"
    params = {"w": workspace, "g": helper, "for": "2 hours", "r": "Look at the queue"}
    scalar(database, GRANT, params, As(workspace=workspace, user=boss))
    assert scalar(database, record, who=support) == 2
    assert refusal(scalar(database, record, who=As(workspace=workspace, user=boss))) == "42501"
    with database.admin() as admin:
        row = admin.execute(
            "SELECT e.actor, e.detail ? 'support_grant_id', g.last_used_at IS NOT NULL FROM audit.event e "
            "JOIN core.support_grant g ON g.workspace_id = e.workspace_id WHERE e.workspace_id = %s "
            "AND e.seq = 2",
            (workspace,),
        ).fetchone()
    assert row == (str(helper), True, True)


def test_the_support_directory_and_actor_names_are_narrow(database: Database) -> None:
    _, workspace, boss, engineer, helper = _team(database)
    directory = "SELECT user_id FROM core.support_directory()"
    staff = run(database, directory, who=As(workspace=workspace, user=boss))
    assert isinstance(staff, list)
    assert (helper,) in staff
    assert refusal(run(database, directory, who=As(workspace=workspace, user=engineer))) == "CS403"
    params = {"w": workspace, "g": helper, "for": "2 hours", "r": "Look at the queue"}
    scalar(database, GRANT, params, As(workspace=workspace, user=boss))
    names = "SELECT user_id, is_support FROM core.audit_actor_names(CAST(:ids AS uuid[]))"
    ids = {"ids": [str(boss), str(helper), str(engineer)]}
    assert run(database, names, ids, As(workspace=workspace, user=engineer)) == [(boss, False)]
    _, other, stranger, _, _ = _team(database)
    assert run(database, names, ids, As(workspace=other, user=stranger)) == []


def test_deactivation_is_an_organisation_mark_with_the_account_switch(database: Database) -> None:
    org, workspace, _, engineer, _ = _team(database)
    with database.admin() as admin:
        owner, outsider = seed.user(admin), seed.user(admin)
        seed.org_admin(admin, org, owner)
    who = As(user=owner)
    params = {"o": org, "u": engineer, "a": False}
    assert refusal(scalar(database, DEACTIVATE, params, As(user=engineer))) == "CS403"
    assert refusal(scalar(database, DEACTIVATE, {**params, "u": outsider}, who)) == "CS404"
    assert refusal(scalar(database, DEACTIVATE, {**params, "u": owner}, who)) == "CS400"
    assert scalar(database, DEACTIVATE, params, who) is True
    assert scalar(database, DEACTIVATE, params, who) is False
    assert scalar(database, DEACTIVATE, {**params, "a": True}, who) is True
    with database.admin() as admin:
        jobs = admin.execute(
            "SELECT workspace_id, payload ->> 'enabled' FROM core.job WHERE kind = 'identity_sync' "
            "AND payload ->> 'user_id' = %s ORDER BY id",
            (str(engineer),),
        ).fetchall()
        assert jobs == [(None, "false"), (None, "true")]
        assert [step for step, _, _ in org_actions(admin, org)] == [
            "person.deactivated",
            "person.reactivated",
        ]
    mark = "SELECT reactivated_at IS NOT NULL FROM core.deactivation"
    assert run(database, mark, who=As(user=engineer)) == [(True,)]
    assert run(database, mark, who=As(workspace=workspace)) == []


# Part 3 functions: job retry, support grants and reads, the support directory, actor names, deactivation.
