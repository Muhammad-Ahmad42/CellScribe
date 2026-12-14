from alembic import op

revision = "p54_03"
down_revision = "p54_02"
branch_labels = None
depends_on = None


KINDS = "('issue', 'report', 'reply', 'answer')"
OWNER = (
    "(owner_kind = 'issue' AND issue_id IS NOT NULL AND report_id IS NULL AND owner_id IS NULL) OR "
    "(owner_kind = 'report' AND report_id IS NOT NULL AND issue_id IS NULL AND owner_id IS NULL) OR "
    "(owner_kind IN ('reply', 'answer') AND owner_id IS NOT NULL AND issue_id IS NULL AND report_id IS NULL)"
)
UPGRADE = [
    "ALTER TABLE ai.facts_packet DROP CONSTRAINT facts_packet_owner",
    "ALTER TABLE ai.facts_packet ADD COLUMN owner_kind text, ADD COLUMN owner_id uuid",
    "UPDATE ai.facts_packet SET owner_kind = CASE WHEN issue_id IS NOT NULL THEN 'issue' ELSE 'report' END",
    "ALTER TABLE ai.facts_packet ALTER COLUMN owner_kind SET NOT NULL",
    f"ALTER TABLE ai.facts_packet ADD CONSTRAINT facts_packet_kind CHECK (owner_kind IN {KINDS})",
    f"ALTER TABLE ai.facts_packet ADD CONSTRAINT facts_packet_owner CHECK ({OWNER})",
    "REVOKE UPDATE ON ai.facts_packet FROM cs_app",
]
DOWNGRADE = [
    "GRANT UPDATE ON ai.facts_packet TO cs_app",
    "ALTER TABLE ai.facts_packet DROP CONSTRAINT facts_packet_owner, DROP CONSTRAINT facts_packet_kind",
    "ALTER TABLE ai.facts_packet DROP COLUMN owner_id, DROP COLUMN owner_kind",
    "ALTER TABLE ai.facts_packet ADD CONSTRAINT facts_packet_owner "
    "CHECK (num_nonnulls(issue_id, report_id) = 1)",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.4: a packet names its owner kind, and the application role can no longer change a packet.
