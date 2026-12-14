from alembic import op

revision = "p55_03"
down_revision = "p55_02"
branch_labels = None
depends_on = None

LATEST = """
CREATE VIEW ai.cause_label_latest WITH (security_invoker = true) AS
WITH latest AS (
  SELECT DISTINCT ON (l.workspace_id, l.issue_id, l.cause_code, l.labelled_by)
         l.workspace_id, l.issue_id, l.cause_code, l.labelled_by, l.verdict, l.right_cause_code, l.created_at
    FROM ai.label l
   WHERE l.cause_code IS NOT NULL
   ORDER BY l.workspace_id, l.issue_id, l.cause_code, l.labelled_by, l.created_at DESC
), kept AS (SELECT * FROM latest WHERE verdict <> 'not_sure')
SELECT k.workspace_id, k.issue_id, k.cause_code, k.labelled_by, k.verdict, k.right_cause_code, k.created_at
  FROM kept k
 WHERE (SELECT count(DISTINCT x.verdict) FROM kept x
         WHERE x.workspace_id = k.workspace_id AND x.issue_id = k.issue_id AND x.cause_code = k.cause_code)
             = 1
"""
UPGRADE = [
    "ALTER TABLE ai.label ADD COLUMN IF NOT EXISTS reason_code text",
    "ALTER TABLE ai.label ADD CONSTRAINT label_right_cause CHECK (cause_code IS NULL OR "
    "((verdict = 'rejected') = (right_cause_code IS NOT NULL) "
    "AND right_cause_code IS DISTINCT FROM cause_code))",
    "CREATE INDEX label_by_cause ON ai.label "
    "(workspace_id, issue_id, cause_code, labelled_by, created_at DESC)",
    LATEST,
    "GRANT SELECT ON ai.cause_label_latest TO cs_app, cs_support",
]
DOWNGRADE = [
    "DROP VIEW ai.cause_label_latest",
    "DROP INDEX ai.label_by_cause",
    "ALTER TABLE ai.label DROP CONSTRAINT label_right_cause",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.5: the right-cause rule and index on labels, and the latest-label view (no not_sure, no splits).
