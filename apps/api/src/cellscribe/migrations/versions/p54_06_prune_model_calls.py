from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p54_06"
down_revision = "p54_05"
branch_labels = None
depends_on = None

SIGNATURE = "core.prune_model_calls()"
FUNCTION = """
CREATE FUNCTION core.prune_model_calls() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_rows integer;
  v_held uuid[] := core.held_workspaces();
BEGIN
  WITH gone AS (
    DELETE FROM ai.model_call WHERE ctid IN (
      SELECT t.ctid FROM ai.model_call t
       WHERE t.created_at < now() - interval '13 months' AND NOT (t.workspace_id = ANY (v_held))
       LIMIT 10000)
    RETURNING 1)
  SELECT count(*)::integer INTO v_rows FROM gone;
  IF v_rows > 0 THEN
    PERFORM audit.append_platform_event(
      'retention.pruned', 'ai.model_call', jsonb_build_object('rows', v_rows));
  END IF;
  RETURN v_rows;
END $$
"""
UPGRADE = [
    FUNCTION,
    *hand_to_definer(SIGNATURE, ["cs_scheduler"]),
    "GRANT DELETE ON ai.model_call TO cs_definer",
]
DOWNGRADE = ["REVOKE DELETE ON ai.model_call FROM cs_definer", f"DROP FUNCTION {SIGNATURE}"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.4: the 13-month prune of model-call rows, skipping held workspaces, for the scheduler only.
