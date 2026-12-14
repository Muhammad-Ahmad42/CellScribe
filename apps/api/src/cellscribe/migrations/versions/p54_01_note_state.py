from alembic import op

revision = "p54_01"
down_revision = "p53_07"
branch_labels = None
depends_on = None


UPGRADE = [
    "ALTER TABLE ai.note ADD COLUMN state text, ADD COLUMN approved_version integer, ADD COLUMN run_id uuid",
    "UPDATE ai.note SET state = CASE WHEN none_reason IS NULL THEN 'waiting' ELSE 'none' END",
    "ALTER TABLE ai.note ALTER COLUMN state SET NOT NULL",
    "ALTER TABLE ai.note ADD CONSTRAINT note_state CHECK ("
    "state IN ('waiting', 'approved', 'rejected', 'expired', 'none')"
    " AND ((state = 'none') = (none_reason IS NOT NULL))"
    " AND (state <> 'approved' OR approved_version IS NOT NULL))",
    "ALTER TABLE ai.note ADD CONSTRAINT note_approved FOREIGN KEY (id, approved_version) "
    "REFERENCES ai.note_version (note_id, version)",
    "ALTER TABLE ai.note ADD CONSTRAINT note_run FOREIGN KEY (workspace_id, run_id) "
    "REFERENCES analysis.run (workspace_id, id)",
    "CREATE INDEX note_by_run ON ai.note (workspace_id, run_id, state, created_at, id)",
]
DOWNGRADE = [
    "DROP INDEX ai.note_by_run",
    "ALTER TABLE ai.note DROP CONSTRAINT note_run, DROP CONSTRAINT note_approved, DROP CONSTRAINT note_state",
    "ALTER TABLE ai.note DROP COLUMN run_id, DROP COLUMN approved_version, DROP COLUMN state",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.4: a note's state, its approved version and its run, with the list index.
