from alembic import op

revision = "p55_01"
down_revision = "p54_07"
branch_labels = None
depends_on = None

REASON_CODES = (
    "'figure_wrong', 'cause_wrong', 'not_enough_evidence', 'not_a_real_issue', 'needs_person', "
    "'wrong_recipients', 'verdict_wrong', 'needs_rewording', 'files_missing', 'address_wrong', "
    "'should_not_get_it', 'someone_missing', 'other'"
)
UPGRADE = [
    "ALTER TABLE workflow.approval ADD COLUMN remind_at timestamptz, ADD COLUMN reminded_at timestamptz",
    "ALTER TABLE workflow.approval ADD CONSTRAINT approval_comment CHECK (length(comment) <= 500)",
    "ALTER TABLE workflow.approval ADD CONSTRAINT approval_reason_code "
    f"CHECK (reason_code IN ({REASON_CODES}))",
    "ALTER TABLE workflow.approval ADD CONSTRAINT approval_list_change CHECK (subject_type <> "
    "'recipient_list_change' OR (requested_by IS NOT NULL AND decided_by IS DISTINCT FROM requested_by))",
    "CREATE INDEX approval_decided ON workflow.approval (workspace_id, decided_at DESC, id) "
    "WHERE status = 'decided'",
    "CREATE INDEX approval_expiring ON workflow.approval (expires_at) WHERE status = 'pending'",
    "CREATE INDEX approval_to_remind ON workflow.approval (remind_at) "
    "WHERE status = 'pending' AND reminded_at IS NULL AND remind_at IS NOT NULL",
]
DOWNGRADE = [
    "DROP INDEX workflow.approval_to_remind",
    "DROP INDEX workflow.approval_expiring",
    "DROP INDEX workflow.approval_decided",
    "ALTER TABLE workflow.approval DROP CONSTRAINT approval_list_change, "
    "DROP CONSTRAINT approval_reason_code, DROP CONSTRAINT approval_comment",
    "ALTER TABLE workflow.approval DROP COLUMN reminded_at, DROP COLUMN remind_at",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.5: approval reminders, comment and reason checks, the list-change rule (P33) and sweep indexes.
