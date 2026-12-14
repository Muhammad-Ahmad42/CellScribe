from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p59_17"
down_revision = "p59_16"
branch_labels = None
depends_on = None

NAME = "core.purge_agent_checkpoints"
TABLES = ("checkpoint_blobs", "checkpoint_writes", "checkpoints")
BATCH = 10000
STALE = (
    "SELECT thread_id, workspace_id FROM agent.checkpoints GROUP BY thread_id, workspace_id "
    "HAVING max(created_at) < now() - interval '14 days'"
)


STEP = """
  WITH gone AS (
    DELETE FROM agent.{table} WHERE ctid IN (
      SELECT t.ctid FROM agent.{table} t
      WHERE NOT (t.workspace_id = ANY (v_held))
        AND (t.thread_id, t.workspace_id) IN ({stale}) LIMIT {batch})
    RETURNING 1)
  SELECT count(*)::integer INTO v_rows FROM gone;
  v_total := v_total + v_rows;"""


def delete_step(table: str) -> str:
    return STEP.format(table=table, stale=STALE, batch=BATCH)


def body() -> str:
    steps = "".join(delete_step(table) for table in TABLES)
    return f"""
CREATE OR REPLACE FUNCTION {NAME}() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_rows integer;
  v_total integer := 0;
  v_held uuid[] := core.held_workspaces();
BEGIN{steps}
  IF v_total > 0 THEN
    PERFORM audit.append_platform_event('retention.purged', 'agent.checkpoints',
                                        jsonb_build_object('rows', v_total));
  END IF;
  RETURN v_total;
END $$
"""


def upgrade() -> None:
    for table in TABLES:
        op.execute(f"GRANT SELECT, DELETE ON agent.{table} TO cs_definer")
    op.execute(body())
    for statement in hand_to_definer(f"{NAME}()", ["cs_scheduler"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {NAME}()")
    for table in TABLES:
        op.execute(f"REVOKE SELECT, DELETE ON agent.{table} FROM cs_definer")


# AG-4: the 14-day checkpoint purge, skipping workspaces under a retention hold, scheduler only.
