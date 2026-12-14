from alembic import op

revision = "p54_05"
down_revision = "p54_04"
branch_labels = None
depends_on = None


PURPOSES = "('note', 'summary', 'classify', 'extract', 'plan', 'draft', 'answer')"
UPGRADE = [
    "ALTER TABLE ai.model_call ADD COLUMN facts_packet_id uuid, ADD COLUMN attempt smallint, "
    "ADD COLUMN request_hash text, ADD COLUMN output_hash text, ADD COLUMN error_code text, "
    "ADD COLUMN cache_hit boolean NOT NULL DEFAULT false",
    "ALTER TABLE ai.model_call ADD CONSTRAINT model_call_packet FOREIGN KEY (workspace_id, facts_packet_id) "
    "REFERENCES ai.facts_packet (workspace_id, id)",
    "ALTER TABLE ai.model_call ADD CONSTRAINT model_call_attempt CHECK (attempt > 0)",
    "ALTER TABLE ai.model_call DROP CONSTRAINT model_call_purpose",
    f"ALTER TABLE ai.model_call ADD CONSTRAINT model_call_purpose CHECK (purpose IN {PURPOSES})",
    "CREATE INDEX model_call_request ON ai.model_call (workspace_id, request_hash, created_at)",
]
DOWNGRADE = [
    "DROP INDEX ai.model_call_request",
    "ALTER TABLE ai.model_call DROP CONSTRAINT model_call_purpose",
    "ALTER TABLE ai.model_call ADD CONSTRAINT model_call_purpose CHECK (length(purpose) > 0)",
    "ALTER TABLE ai.model_call DROP CONSTRAINT model_call_attempt, DROP CONSTRAINT model_call_packet",
    "ALTER TABLE ai.model_call DROP COLUMN cache_hit, DROP COLUMN error_code, DROP COLUMN output_hash, "
    "DROP COLUMN request_hash, DROP COLUMN attempt, DROP COLUMN facts_packet_id",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.4: a model call names its packet, attempt and hashes, and its purpose is one of seven.
