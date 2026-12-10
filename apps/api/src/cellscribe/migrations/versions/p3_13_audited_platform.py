from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function

revision = "p3_13"
down_revision = "p3_12"
branch_labels = None
depends_on = None

HELD_SIGNATURE = "core.held_workspaces()"
HELD_WORKSPACES = """
CREATE FUNCTION core.held_workspaces() RETURNS uuid[]
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT coalesce(array_agg(w.id), '{}') FROM core.workspace w
       WHERE w.settings @> '{"retention_hold": true}' $$
"""
DROP_EXPIRED_PARTITIONS = """
CREATE OR REPLACE FUNCTION core.drop_expired_partitions() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_table record;
  v_part text;
  v_dropped integer := 0;
  v_held uuid[] := core.held_workspaces();
  v_found uuid[];
  v_rows bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('core.partitions'));
  FOR v_table IN SELECT * FROM core.partition_allow_list() LOOP
    FOR v_part IN
      SELECT c.relname FROM pg_inherits i
        JOIN pg_class c ON c.oid = i.inhrelid
        JOIN pg_class p ON p.oid = i.inhparent
        JOIN pg_namespace n ON n.oid = p.relnamespace
       WHERE n.nspname = v_table.schema_name AND p.relname = v_table.table_name
         AND c.relname ~ ('^' || v_table.table_name || '_[0-9]{4}_[0-9]{2}$')
       ORDER BY c.relname
    LOOP
      CONTINUE WHEN to_date(right(v_part, 7), 'YYYY_MM') + interval '1 month'
                    > (now() AT TIME ZONE 'UTC') - v_table.kept_for;
      EXECUTE format('SELECT coalesce(array_agg(DISTINCT workspace_id), ''{}''), count(*) FROM %I.%I',
                     v_table.schema_name, v_part) INTO v_found, v_rows;
      CONTINUE WHEN v_found && v_held;
      EXECUTE format('DROP TABLE %I.%I', v_table.schema_name, v_part);
      PERFORM audit.append_platform_event('partition.dropped', v_table.schema_name || '.' || v_part,
                jsonb_build_object('parent', v_table.schema_name || '.' || v_table.table_name,
                                   'rows', v_rows, 'workspaces', to_jsonb(v_found)));
      v_dropped := v_dropped + 1;
    END LOOP;
  END LOOP;
  RETURN v_dropped;
END $$
"""
RECORD_ORG_OUTBOUND = """
CREATE OR REPLACE FUNCTION delivery.record_org_outbound(
    p_organisation uuid, p_template text, p_address text, p_subject text, p_invitation uuid)
  RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_id uuid := uuidv7();
BEGIN
  IF p_organisation IS NULL OR coalesce(btrim(p_template), '') = ''
     OR coalesce(btrim(p_address), '') = '' THEN
    RAISE EXCEPTION 'outbound-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO delivery.outbound (id, workspace_id, organisation_id, template, address, subject, invitation_id)
  VALUES (v_id, NULL, p_organisation, p_template, lower(btrim(p_address)), p_subject, p_invitation);
  PERFORM audit.append_org_event(p_organisation, 'outbound.queued', 'outbound:' || v_id,
                                 jsonb_build_object('template', p_template, 'invitation_id', p_invitation),
                                 NULL, NULL);
  RETURN v_id;
END $$
"""


def upgrade() -> None:
    op.execute(HELD_WORKSPACES)
    for statement in hand_to_definer(HELD_SIGNATURE, []):
        op.execute(statement)
    op.execute(DROP_EXPIRED_PARTITIONS)
    op.execute(RECORD_ORG_OUTBOUND)


def downgrade() -> None:
    op.execute(earlier_function("mvp12_03", "RECORD_ORG_OUTBOUND"))
    op.execute(earlier_function("mvp2_07", "DROP_EXPIRED_PARTITIONS"))
    op.execute(f"DROP FUNCTION {HELD_SIGNATURE}")


# Partition drops honour retention holds and go on the platform chain; organisation email on its chain.
