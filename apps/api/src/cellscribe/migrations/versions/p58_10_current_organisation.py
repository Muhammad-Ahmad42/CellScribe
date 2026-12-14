from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p58_10"
down_revision = "p58_09"
branch_labels = None
depends_on = None

SIGNATURE = "core.current_organisation_id()"
FUNCTION = """
CREATE FUNCTION core.current_organisation_id()
  RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT w.organisation_id FROM core.workspace w WHERE w.id = core.current_workspace()
$$
"""


def upgrade() -> None:
    op.execute(FUNCTION)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# Delivery: a definer that gives jobs without a user the organisation of the current workspace.
