from alembic import op

from cellscribe.core.db.history import earlier_function, edited_function

revision = "p51_09"
down_revision = "p51_08"
branch_labels = None
depends_on = None

OWN = "workspace_id IS NOT DISTINCT FROM core.current_workspace() AND "
GUARDED = (
    ("p44_01", "SET_JOB_STEP", "WHERE id = p_id AND locked_by", f"WHERE id = p_id AND {OWN}locked_by"),
    ("p44_01", "RELEASE_JOB", "WHERE id = p_id AND locked_by", f"WHERE id = p_id AND {OWN}locked_by"),
    ("mvp2_03", "HEARTBEAT_JOB", "WHERE id = p_id AND locked_by", f"WHERE id = p_id AND {OWN}locked_by"),
    (
        "mvp2_03",
        "FINISH_JOB",
        "WHERE j.id = p_id AND j.locked_by",
        f"WHERE j.id = p_id AND j.{OWN}j.locked_by",
    ),
)
REVOKE = "REVOKE SELECT ON intake.mail_message FROM cs_support"
TABLE_GRANT = "GRANT SELECT ON intake.mail_message TO cs_support"
COLUMN_GRANT = """
DO $$
DECLARE v_columns text;
BEGIN
  SELECT string_agg(quote_ident(attname), ', ' ORDER BY attnum) INTO v_columns
    FROM pg_attribute
   WHERE attrelid = 'intake.mail_message'::regclass AND attnum > 0 AND NOT attisdropped
     AND attname <> 'body_masked';
  EXECUTE format('GRANT SELECT (%s) ON intake.mail_message TO cs_support', v_columns);
END $$
"""


def upgrade() -> None:
    for revision_name, constant, old, new in GUARDED:
        op.execute(edited_function(revision_name, constant, old, new))
    op.execute(REVOKE)
    op.execute(COLUMN_GRANT)


def downgrade() -> None:
    op.execute(REVOKE)
    op.execute(TABLE_GRANT)
    for revision_name, constant, _, _ in reversed(GUARDED):
        op.execute(earlier_function(revision_name, constant))


# Batch 5.1: job functions act only on the caller's workspace, and support reads no masked mail text.
