from alembic import op

revision = "p51_11"
down_revision = "p51_10"
branch_labels = None
depends_on = None

REVOKE = "REVOKE SELECT ON intake.mail_message FROM cs_support"
GRANT = """
DO $$
DECLARE v_columns text;
BEGIN
  SELECT string_agg(quote_ident(attname), ', ' ORDER BY attnum) INTO v_columns
    FROM pg_attribute
   WHERE attrelid = 'intake.mail_message'::regclass AND attnum > 0 AND NOT attisdropped
     AND attname <> ALL (%s::text[]);
  EXECUTE format('GRANT SELECT (%%s) ON intake.mail_message TO cs_support', v_columns);
END $$
"""


def regrant(hidden: str) -> None:
    op.execute(REVOKE)
    op.execute(GRANT % f"'{hidden}'")


def upgrade() -> None:
    regrant("{body_masked,headers}")


def downgrade() -> None:
    regrant("{body_masked}")


# Batch 5.1: support reads neither the masked mail text nor the raw header values.
