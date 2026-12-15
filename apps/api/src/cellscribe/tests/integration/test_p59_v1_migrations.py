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

START = "p59_02"
HEAD = "p59_26"
CHAIN = [
    "p59_26",
    "p59_25",
    "p59_24",
    "p59_23",
    "p59_22",
    "p59_19",
    "p59_18",
    "p59_17",
    "p59_16",
    "p59_15",
    "p59_14",
    "p59_13",
    "p59_12",
    "p59_11",
    "p59_10",
    "p59_09",
    "p59_08",
    "p59_07",
    "p59_06",
    "p59_05",
    "p59_04",
    "p59_03",
    "p59_02",
]
TENANT_TABLES = (
    "net.neighbour",
    "net.config_change",
    "net.alarm",
    "workflow.issue_state",
    "workflow.change",
    "workflow.verification",
    "workflow.ticket_link",
    "analysis.forecast",
    "ai.kb_document",
    "ai.kb_chunk",
    "ai.question",
    "field.test_plan",
    "field.visit",
    "field.session",
    "field.sample",
    "field.test_result",
    "field.point",
    "core.api_key",
    "core.integration",
    "delivery.webhook",
    "delivery.webhook_delivery",
    "commercial.usage_day",
    "analysis.cause_model",
)
DEFINERS = (
    "core.api_key_lookup(bytea)",
    "commercial.workspace_subscription()",
    "commercial.workspace_licence()",
    "core.sso_read(uuid)",
    "core.sso_save(uuid, integer, boolean, text, text, text, bytea, text[], jsonb)",
    "core.sso_note_test(uuid, text, timestamptz, text, integer, text[])",
    "core.audit_identity_sync(uuid, text, boolean)",
    "delivery.audit_branding(text, integer)",
    "core.extend_support_grant(uuid, integer, integer)",
    "core.purge_agent_checkpoints()",
    "core.current_workspace_ai()",
    "core.invitation_send_ticket(uuid)",
    "core.sso_domains_taken(uuid, text[])",
    "core.held_job_count()",
    "core.current_workspace_name()",
    "delivery.send_org_attempts(bigint)",
)
CLOSED = """
SELECT NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    WHERE a.grantee = 0),
       pg_get_userbyid(p.proowner), p.prosecdef, coalesce(p.proconfig::text, '')
  FROM pg_proc p WHERE p.oid = %s::regprocedure
"""
ORG_TABLES = ("commercial.subscription", "commercial.licence", "commercial.billing_event", "core.org_sso")


@pytest.fixture
def scratch(database: Database) -> Iterator[str]:
    with scratch_database(database, "cellscribe_p59v1_scratch") as name:
        yield name


def test_p59_v1_chain_goes_up_down_and_up(database: Database, scratch: str) -> None:
    script = ScriptDirectory.from_config(alembic_config(database))
    assert len(script.get_heads()) == 1
    assert [found.revision for found in script.walk_revisions(START, HEAD)] == CHAIN
    migrate(database, START, scratch)
    migrate(database, HEAD, scratch)
    rollback(database, START, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == START
        left = admin.execute("SELECT count(*) FROM pg_class WHERE relname = 'alarm'").fetchone()
        assert left == (0,)
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert version(admin) == HEAD


def test_p59_v1_tenant_tables_are_forced_and_refuse_another_workspace(database: Database) -> None:
    problems: list[str] = []
    with database.admin() as admin:
        org = seed.organisation(admin)
        a, b = seed.workspace(admin, org), seed.workspace(admin, org)
        for table in TENANT_TABLES:
            if not forced(admin, table):
                problems.append(f"{table}: row-level security is not enabled and forced")
            seed_row(admin, sample_row(admin, table, a))
            seed_row(admin, sample_row(admin, table, b))
            problems += asyncio.run(probe(database, admin, table, a, b))
            if rows_of(admin, table, a) != 1:
                problems.append(f"{table}: the other workspace's row changed")
    assert problems == []


def test_p59_v1_organisation_tables_are_forced_and_closed_to_the_app(database: Database) -> None:
    with database.admin() as admin:
        for table in ORG_TABLES:
            assert forced(admin, table), table
            grantee = admin.execute(
                "SELECT count(*) FROM information_schema.role_table_grants "
                "WHERE grantee = 'cs_app' AND table_schema || '.' || table_name = %s",
                (table,),
            ).fetchone()
            assert grantee == (0,), table


def test_p59_v1_definers_are_closed_to_public_and_owned_by_cs_definer(database: Database) -> None:
    with database.admin() as admin:
        for signature in DEFINERS:
            closed, owner, definer, config = admin.execute(CLOSED, (signature,)).fetchone() or (0, 0, 0, "")
            assert (closed, owner, definer) == (True, "cs_definer", True), signature
            assert "search_path=pg_catalog, core, pg_temp" in str(config), signature


def test_p59_14_rolls_back_to_the_row_audit_and_the_old_extend(database: Database, scratch: str) -> None:
    migrate(database, HEAD, scratch)
    with database.admin(scratch) as admin:
        assert (
            admin.execute("SELECT 1 FROM pg_trigger WHERE tgname = 'branding_row_audit'").fetchone() is None
        )
    rollback(database, "p59_13", scratch)
    with database.admin(scratch) as admin:
        assert admin.execute("SELECT 1 FROM pg_trigger WHERE tgname = 'branding_row_audit'").fetchone()
        body = admin.execute("SELECT prosrc FROM pg_proc WHERE proname = 'extend_support_grant'").fetchone()
        assert body is not None
        assert "ends_at = ends_at + make_interval" in str(body[0])
        assert admin.execute("SELECT 1 FROM pg_proc WHERE proname = 'audit_branding'").fetchone() is None


def test_p59_v1_report_kinds_accept_the_pack_and_the_verification(database: Database) -> None:
    with database.admin() as admin:
        definition = admin.execute(
            "SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'report_kind'"
        ).fetchone()
    assert definition is not None
    assert "compliance_pack" in str(definition[0])
    assert "verification" in str(definition[0])


# Migration tests for p59_03 to p59_09: chain and round trip, tenancy of each new table, closed definers.
