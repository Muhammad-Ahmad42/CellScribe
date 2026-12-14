from alembic import op

revision = "p53_06"
down_revision = "p53_05"
branch_labels = None
depends_on = None

VIEW = """
CREATE VIEW analysis.load_run WITH (security_invoker = true) AS
SELECT rl.load_id, rl.run_id, r.state, r.started_at
  FROM analysis.run_load rl
  JOIN analysis.run r ON r.workspace_id = rl.workspace_id AND r.id = rl.run_id
"""
UPGRADE = [VIEW, "GRANT SELECT ON analysis.load_run TO cs_app, cs_support"]
DOWNGRADE = ["DROP VIEW analysis.load_run"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.3: the published view that tells a load which runs read it, read with the caller's own rights.
