from alembic import op

from cellscribe.core.db.history import as_replacement, earlier_module

revision = "p44_13"
down_revision = "p44_12"
branch_labels = None
depends_on = None

BATCH = 10000
TEMPLATE = """
CREATE OR REPLACE FUNCTION {name}() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_rows integer;
  v_held uuid[] := core.held_workspaces();
BEGIN
  WITH gone AS (
    {change} WHERE ctid IN (SELECT t.ctid FROM {table} t
                             WHERE {due} AND NOT (t.workspace_id = ANY (v_held)) LIMIT {batch})
    RETURNING 1)
  SELECT count(*)::integer INTO v_rows FROM gone;
  IF v_rows > 0 THEN
    PERFORM audit.append_platform_event('retention.purged', '{table}', jsonb_build_object('rows', v_rows));
  END IF;
  RETURN v_rows;
END $$
"""
PURGES = ("intake.purge_rejects", "core.purge_model_call_text")


def held_body(name: str) -> str:
    table, due, change = earlier_module("p44_03").RULES[name]
    return TEMPLATE.format(name=name, table=table, due=due, change=change.format(table=table), batch=BATCH)


def upgrade() -> None:
    for name in PURGES:
        op.execute(held_body(name))


def downgrade() -> None:
    earlier = earlier_module("p44_03")
    for name in PURGES:
        op.execute(as_replacement(earlier.body(name)))


# L7: the 90-day purges skip workspaces under a retention hold, as the partition drops do.
