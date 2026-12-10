from alembic import op

from cellscribe.core.db.audit import ROW_AUDITED, drop_row_audit, row_audit
from cellscribe.core.db.definer import hand_to_definer

revision = "p3_23"
down_revision = "p3_22"
branch_labels = None
depends_on = None

SIGNATURE = "audit.row_change()"
ROW_CHANGE = """
CREATE FUNCTION audit.row_change() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_new jsonb := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END;
  v_old jsonb := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END;
  v_table text := TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME;
  v_key text;
  v_columns jsonb;
BEGIN
  SELECT string_agg(coalesce(v_new, v_old) ->> k.name, '/' ORDER BY k.position) INTO v_key
    FROM unnest(string_to_array(TG_ARGV[0], ',')) WITH ORDINALITY AS k(name, position);
  SELECT coalesce(jsonb_agg(n.key ORDER BY n.key), '[]') INTO v_columns
    FROM jsonb_each(coalesce(v_new, '{}')) n
   WHERE TG_OP = 'UPDATE' AND n.value IS DISTINCT FROM v_old -> n.key;
  PERFORM audit.append_event((coalesce(v_new, v_old) ->> 'workspace_id')::uuid,
            v_table || '.' || lower(TG_OP), v_table || ':' || coalesce(v_key, ''),
            jsonb_build_object('columns', v_columns));
  RETURN NULL;
END $$
"""


def upgrade() -> None:
    op.execute(ROW_CHANGE)
    for statement in hand_to_definer(SIGNATURE, []):
        op.execute(statement)
    for table, keys in ROW_AUDITED.items():
        for statement in row_audit(table, keys):
            op.execute(statement)


def downgrade() -> None:
    for table in ROW_AUDITED:
        op.execute(drop_row_audit(table))
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# Each change to a security or configuration row writes one workspace event: table, operation, key, columns.
