from alembic import op

revision = "p56_06"
down_revision = "p56_05"
branch_labels = None
depends_on = None

VIEW = """
CREATE VIEW agent.delivery_policy WITH (security_invoker = true) AS
SELECT s.workspace_id, s.inside_domains, r.reviewer_first, r.recipient_list_id
  FROM agent.setting s
  LEFT JOIN agent.release_rule r ON r.workspace_id = s.workspace_id AND r.email_type = 'kpi_report'
"""
UPGRADE = [VIEW, "GRANT SELECT ON agent.delivery_policy TO cs_app"]
DOWNGRADE = ["DROP VIEW agent.delivery_policy"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.6: the view of inside domains and the daily reply's list, read with the caller's rights.
