from alembic import op

revision = "p57_02"
down_revision = "p57_01"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER TABLE agent.agent_run ADD COLUMN thread_id uuid NOT NULL, ADD COLUMN job_id bigint, "
    "ADD COLUMN outcome_code text CONSTRAINT agent_run_outcome "
    "CHECK (outcome_code ~ '^[a-z][a-z0-9_]{0,63}$'), "
    "ADD COLUMN waiting_since timestamptz, ADD COLUMN asked_at timestamptz, "
    "ADD CONSTRAINT agent_run_thread FOREIGN KEY (workspace_id, thread_id) "
    "REFERENCES intake.mail_thread (workspace_id, id)",
    "CREATE INDEX agent_run_by_thread ON agent.agent_run (workspace_id, thread_id)",
    "CREATE UNIQUE INDEX agent_run_one_question ON agent.agent_run (thread_id) WHERE asked_at IS NOT NULL",
    "ALTER TABLE agent.release_rule "
    "ADD CONSTRAINT release_rule_send "
    "CHECK (rule <> 'send' OR email_type IN ('kpi_report', 'analysis_request')), "
    "ADD CONSTRAINT release_rule_complaint "
    "CHECK (email_type <> 'complaint' OR rule IN ('approve', 'hand_over')), "
    "ADD CONSTRAINT release_rule_hand_over CHECK (email_type NOT IN "
    "('alarm_notice', 'change_completed', 'management_request') OR rule = 'hand_over'), "
    "ADD CONSTRAINT release_rule_unknown CHECK (email_type <> 'unknown' OR rule = 'quarantine'), "
    "ADD CONSTRAINT release_rule_reviewer CHECK (NOT reviewer_first OR email_type IN "
    "('kpi_report', 'analysis_request'))",
]
DOWNGRADE = [
    "ALTER TABLE agent.release_rule DROP CONSTRAINT release_rule_reviewer, "
    "DROP CONSTRAINT release_rule_unknown, "
    "DROP CONSTRAINT release_rule_hand_over, DROP CONSTRAINT release_rule_complaint, "
    "DROP CONSTRAINT release_rule_send",
    "DROP INDEX agent.agent_run_one_question",
    "DROP INDEX agent.agent_run_by_thread",
    "ALTER TABLE agent.agent_run DROP COLUMN asked_at, DROP COLUMN waiting_since, DROP COLUMN outcome_code, "
    "DROP COLUMN job_id, DROP COLUMN thread_id",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.7: the agent run's thread, job, outcome and waiting marks; release rules never looser than S4.
