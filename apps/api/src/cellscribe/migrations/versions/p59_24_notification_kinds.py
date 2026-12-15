from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p59_24"
down_revision = "p59_23"
branch_labels = None
depends_on = None

SIGNATURE = "core.current_workspace_name()"
NAME = """
CREATE FUNCTION core.current_workspace_name()
  RETURNS text
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT w.name FROM core.workspace w WHERE w.id = core.current_workspace()
$$
"""


def upgrade() -> None:
    op.execute(NAME)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# B163: a definer giving jobs without a user the workspace's name, for M8 and the O3 admin_assigned line.
