from alembic import op

revision = "p54_07"
down_revision = "p54_06"
branch_labels = None
depends_on = None


REASONS = "('figure_wrong', 'cause_wrong', 'not_enough_evidence', 'not_a_real_issue', 'other')"
UPGRADE = [
    "ALTER TABLE ai.label ADD COLUMN reason_code text",
    "ALTER TABLE ai.label ADD CONSTRAINT label_reason "
    f"CHECK (reason_code IS NULL OR reason_code IN {REASONS})",
]
DOWNGRADE = ["ALTER TABLE ai.label DROP COLUMN reason_code"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.4: the reason code of a note rejection, limited to the note reasons.
