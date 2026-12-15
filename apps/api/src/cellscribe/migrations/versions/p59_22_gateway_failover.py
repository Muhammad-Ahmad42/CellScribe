from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p59_22"
down_revision = "p59_19"
branch_labels = None
depends_on = None

SIGNATURE = "core.held_job_count()"
HELD_JOBS = """
CREATE FUNCTION core.held_job_count()
  RETURNS bigint
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT count(*) FROM core.open_jobs() o WHERE o.step = 'waiting_for_budget' AND o.state <> 'failed'
$$
"""


def upgrade() -> None:
    op.execute(HELD_JOBS)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# Batch TD: a definer counting the workspace's jobs held at the step waiting_for_budget, for the spend meter.
