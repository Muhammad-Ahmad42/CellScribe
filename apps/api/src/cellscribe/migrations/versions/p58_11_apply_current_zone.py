from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p58_11"
down_revision = "p58_10"
branch_labels = None
depends_on = None

SIGNATURE = "core.apply_current_zone()"
FUNCTION = """
CREATE FUNCTION core.apply_current_zone()
  RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT core.apply_zone(core.current_workspace())
$$
"""


def upgrade() -> None:
    op.execute(FUNCTION)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# Administration: the zone switch job applies only its own workspace's zone, as cs_app, through a definer.
