import asyncio

import pytest

from cellscribe.tests.integration import seed
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.probe import forced, probe, rows_of
from cellscribe.tests.integration.samples import sample_row, tenant_tables
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

PART_ONE_TABLES = {"core.membership", "core.support_grant", "core.invitation"}
PART_TWO_A_TABLES = {
    "core.job",
    "core.idempotency",
    "core.feature_flag",
    "core.event_outbox",
    "net.site",
    "net.cell",
    "net.cell_group",
    "net.group_member",
    "kpi.definition",
    "kpi.cell_day",
    "kpi.group_day",
    "kpi.baseline",
    "analysis.model_version",
    "analysis.run",
    "analysis.fault_signature",
    "analysis.episode_group",
    "analysis.episode",
    "analysis.issue",
    "analysis.cause",
    "workflow.approval",
    "workflow.approver_group",
    "workflow.approver_group_member",
    "workflow.approver_assignment",
    "workflow.complaint_rota",
}
PART_TWO_B_TABLES = {
    "intake.source",
    "kpi.column_map",
    "intake.file",
    "intake.load",
    "intake.reject",
    "intake.source_health",
    "intake.mailbox",
    "intake.mail_thread",
    "intake.mail_message",
    "intake.attachment",
    "intake.hold",
    "intake.sender_allowlist",
    "intake.file_rule",
    "delivery.recipient_list",
    "delivery.recipient_list_member",
    "delivery.recipient_list_change",
    "delivery.schedule",
    "delivery.alert_rule",
    "delivery.branding",
    "delivery.report",
    "delivery.report_run",
    "ai.facts_packet",
    "ai.fact",
    "ai.note",
    "ai.note_version",
    "ai.number_check",
    "ai.label",
    "ai.model_call",
    "ai.action",
    "agent.agent_run",
    "agent.tool_call",
    "agent.draft",
    "agent.setting",
    "agent.release_rule",
    "delivery.outbound",
    "delivery.suppression",
    "delivery.notification",
    "delivery.notification_preference",
}
PART_THREE_TABLES = {"audit.event"}

PART_FIVE_ONE_TABLES = {"intake.file_rule_set"}
PART_FIVE_TWO_TABLES = {
    "intake.source_test",
    "intake.source_test_reject",
    "intake.duplicate",
    "kpi.load_row",
    "net.topology_import",
    "net.topology_reject",
}
PART_FIVE_THREE_TABLES = {"analysis.run_load", "analysis.run_step", "analysis.cause_type"}
PART_FIVE_FIVE_TO_EIGHT_TABLES = {
    "workflow.approver_setting",
    "delivery.outbound_item",
    "agent.reply",
    "delivery.branding_logo",
}
PART_FIVE_NINE_V1_TABLES = {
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
}


def test_every_tenant_table_isolates_workspaces(database: Database) -> None:
    problems: list[str] = []
    with database.admin() as admin:
        tables = tenant_tables(admin)
        assert (
            set(tables)
            >= PART_ONE_TABLES
            | PART_TWO_A_TABLES
            | PART_TWO_B_TABLES
            | PART_THREE_TABLES
            | PART_FIVE_ONE_TABLES
            | PART_FIVE_TWO_TABLES
            | PART_FIVE_THREE_TABLES
            | PART_FIVE_FIVE_TO_EIGHT_TABLES
            | PART_FIVE_NINE_V1_TABLES
        )
        org = seed.organisation(admin)
        a, b = seed.workspace(admin, org), seed.workspace(admin, org)
        for table in tables:
            if not forced(admin, table):
                problems.append(f"{table}: row-level security is not enabled and forced")
            seed_row(admin, sample_row(admin, table, a))
            seed_row(admin, sample_row(admin, table, b))
            problems += asyncio.run(probe(database, admin, table, a, b))
            if rows_of(admin, table, a) != 1:
                problems.append(f"{table}: the other workspace's row changed")
    assert problems == []


# Catalogue-driven isolation: every table with workspace_id, today's and every later one, proved per table.
