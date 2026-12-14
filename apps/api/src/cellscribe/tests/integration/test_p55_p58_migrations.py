import asyncio
from collections.abc import Iterator

import pytest
from alembic.script import ScriptDirectory

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.harness import Database, alembic_config, migrate, rollback
from cellscribe.tests.integration.migration_tools import scratch_database, version
from cellscribe.tests.integration.probe import forced, probe, rows_of
from cellscribe.tests.integration.samples import sample_row
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

START = "p54_07"
HEAD = "p59_14"
NEW_TABLES = ("workflow.approver_setting", "delivery.outbound_item", "agent.reply", "delivery.branding_logo")
DEFINERS = (
    "audit.verify_and_anchor(text, text, bigint, bytea, uuid, bigint)",
    "audit.verify_workspace_chain(uuid, bigint, bigint, bytea)",
    "audit.org_ref(bigint)",
    "core.open_jobs_of_kind(text)",
    "core.enqueue_due_approval_sweeps()",
    "delivery.enqueue_due_schedules(integer)",
    "core.member_addresses()",
    "core.member_invitation_for_send(uuid)",
    "core.first_admin_invitation(uuid)",
    "core.notify_chain_broken(uuid, bigint)",
    "delivery.record_org_outbound(uuid, text, text, text, uuid, text)",
    "delivery.mark_org_outbound(uuid, boolean, text, text, boolean)",
    "core.claim_job(text[], text)",
    "core.update_own_profile(text, integer)",
    "core.org_memberships(uuid, text, uuid)",
    "core.org_memberships_counts(uuid)",
    "core.find_membership(uuid, uuid)",
    "core.membership_candidates(uuid, uuid)",
    "core.org_users_page(uuid, uuid, integer)",
    "core.org_invitations_page(uuid, uuid, integer)",
    "core.invitation_preview(text)",
    "core.accept_invitation(text)",
    "core.create_invitation(uuid, uuid, text, text)",
    "core.resend_invitation(uuid)",
    "core.invite_org_admin(uuid, text)",
    "core.update_workspace_settings(uuid, text, text, text, jsonb, integer)",
    "core.set_workspace_zone(uuid, text, integer)",
    "core.apply_zone(uuid)",
    "core.set_setup_skip(uuid, text, boolean, integer)",
    "core.identity_target(uuid)",
    "core.extend_support_grant(uuid, integer, integer)",
    "core.end_support_grant(uuid, integer)",
    "core.support_grants_page(uuid, integer)",
    "core.my_support_grants()",
    "core.create_workspace(uuid, uuid, text, text, text, text, text)",
    "core.update_organisation(uuid, text, text, text, integer)",
)
CLOSED = """
SELECT NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    WHERE a.grantee = 0),
       pg_get_userbyid(p.proowner), p.prosecdef, coalesce(p.proconfig::text, '')
  FROM pg_proc p WHERE p.oid = %s::regprocedure
"""


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p55_scratch") as name:
        yield name


def test_the_new_steps_chain_on_p54_07_to_one_head(database: Database) -> None:
    script = ScriptDirectory.from_config(alembic_config(database))
    assert len(script.get_heads()) == 1
    walked = [found.revision for found in script.walk_revisions(START, HEAD)]
    assert walked[-1] == START
    assert walked[-2] == "p55_01"
    assert len(walked) - 1 == 5 + 6 + 5 + 12 + 2 + 12
    assert "p57_05" in walked


def test_the_whole_chain_goes_up_down_to_p54_07_and_up_again(database: Database, scratch: str) -> None:
    migrate(database, START, scratch)
    migrate(database, "head", scratch)
    rollback(database, START, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == START
    migrate(database, "head", scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == ScriptDirectory.from_config(alembic_config(database)).get_current_head()


def test_each_new_tenant_table_is_forced_and_refuses_another_workspace(database: Database) -> None:
    problems: list[str] = []
    with database.admin() as admin:
        org = seed.organisation(admin)
        a, b = seed.workspace(admin, org), seed.workspace(admin, org)
        for table in NEW_TABLES:
            if not forced(admin, table):
                problems.append(f"{table}: row-level security is not enabled and forced")
            seed_row(admin, sample_row(admin, table, a))
            seed_row(admin, sample_row(admin, table, b))
            problems += asyncio.run(probe(database, admin, table, a, b))
            if rows_of(admin, table, a) != 1:
                problems.append(f"{table}: the other workspace's row changed")
    assert problems == []


def test_every_new_definer_is_closed_to_public_owned_by_cs_definer_with_a_fixed_path(
    database: Database,
) -> None:
    with database.admin() as admin:
        for signature in DEFINERS:
            closed, owner, definer, config = admin.execute(CLOSED, (signature,)).fetchone() or (0, 0, 0, "")
            assert closed, signature
            assert owner == "cs_definer", signature
            assert definer, signature
            assert "search_path=pg_catalog, core, pg_temp" in str(config), signature


# Migration tests for batches 5.5 to 5.8: chain, round trip, tenancy of new tables and closed definers.
