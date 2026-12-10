from alembic import op

from cellscribe.core.db.definer import execute_grants

revision = "mvp2_07"
down_revision = "mvp2_06"
branch_labels = None
depends_on = None

ALLOW_LIST = """
CREATE FUNCTION core.partition_allow_list()
  RETURNS TABLE (schema_name text, table_name text, months_back integer, months_ahead integer,
                 kept_for interval)
  LANGUAGE sql IMMUTABLE SET search_path = pg_catalog, core, pg_temp
AS $$ VALUES ('core', 'event_outbox', 0, 2, interval '1 month'),
             ('kpi', 'cell_day', 3, 2, interval '5 years') $$
"""
CREATE_PARTITIONS = """
CREATE FUNCTION core.create_partitions() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_table record;
  v_month date;
  v_name text;
  v_made integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('core.partitions'));
  FOR v_table IN SELECT * FROM core.partition_allow_list() LOOP
    CONTINUE WHEN to_regclass(format('%I.%I', v_table.schema_name, v_table.table_name)) IS NULL;
    FOR v_month IN
      SELECT generate_series(
               date_trunc('month', now() AT TIME ZONE 'UTC') - make_interval(months => v_table.months_back),
               date_trunc('month', now() AT TIME ZONE 'UTC') + make_interval(months => v_table.months_ahead),
               interval '1 month')::date
    LOOP
      v_name := v_table.table_name || '_' || to_char(v_month, 'YYYY_MM');
      CONTINUE WHEN to_regclass(format('%I.%I', v_table.schema_name, v_name)) IS NOT NULL;
      EXECUTE format('CREATE TABLE %I.%I PARTITION OF %I.%I FOR VALUES FROM (%L) TO (%L)',
                     v_table.schema_name, v_name, v_table.schema_name, v_table.table_name,
                     v_month::text || ' 00:00+00', (v_month + interval '1 month')::date::text || ' 00:00+00');
      v_made := v_made + 1;
    END LOOP;
  END LOOP;
  RETURN v_made;
END $$
"""
DROP_EXPIRED_PARTITIONS = """
CREATE FUNCTION core.drop_expired_partitions() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_table record;
  v_part text;
  v_dropped integer := 0;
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
      EXECUTE format('DROP TABLE %I.%I', v_table.schema_name, v_part);
      v_dropped := v_dropped + 1;
    END LOOP;
  END LOOP;
  RETURN v_dropped;
END $$
"""
FUNCTIONS = {
    "core.partition_allow_list()": ALLOW_LIST,
    "core.create_partitions()": CREATE_PARTITIONS,
    "core.drop_expired_partitions()": DROP_EXPIRED_PARTITIONS,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        roles = [] if signature == "core.partition_allow_list()" else ["cs_scheduler"]
        for statement in execute_grants(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# MVP-2: the owner-owned partition functions over a fixed allow-list, run only by cs_scheduler.
