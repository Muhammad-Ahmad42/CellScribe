from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p52_09"
down_revision = "p52_08"
branch_labels = None
depends_on = None

SIGNATURE = "core.current_workspace_basics()"
BASICS = """
CREATE FUNCTION core.current_workspace_basics()
  RETURNS TABLE (time_zone text, data_health_threshold numeric, stale_after_hours numeric)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT w.time_zone,
         CASE WHEN jsonb_typeof(w.settings -> 'data_health_threshold') = 'number'
              THEN (w.settings ->> 'data_health_threshold')::numeric END,
         CASE WHEN jsonb_typeof(w.settings -> 'stale_after_hours') = 'number'
              THEN (w.settings ->> 'stale_after_hours')::numeric END
    FROM core.workspace w WHERE w.id = core.current_workspace()
$$
"""


def upgrade() -> None:
    op.execute(BASICS)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# Batch 5.2: a definer that returns the current workspace's zone and health settings to jobs without a user.
