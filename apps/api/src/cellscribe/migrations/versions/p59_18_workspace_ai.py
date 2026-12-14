from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p59_18"
down_revision = "p59_17"
branch_labels = None
depends_on = None

SIGNATURE = "core.current_workspace_ai()"
AI_LIMITS = """
CREATE FUNCTION core.current_workspace_ai()
  RETURNS TABLE (ai_daily_budget numeric, data_region text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT CASE WHEN jsonb_typeof(w.settings -> 'ai_daily_budget') = 'number'
              THEN (w.settings ->> 'ai_daily_budget')::numeric END,
         w.data_region
    FROM core.workspace w WHERE w.id = core.current_workspace()
$$
"""


def upgrade() -> None:
    op.execute(AI_LIMITS)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# B167 AI-2 and AI-3: a definer giving jobs without a user the workspace's AI budget and data region.
