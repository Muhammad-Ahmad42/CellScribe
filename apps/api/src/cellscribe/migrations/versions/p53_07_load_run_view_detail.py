from alembic import op

revision = "p53_07"
down_revision = "p53_06"
branch_labels = None
depends_on = None

WIDER = """
CREATE OR REPLACE VIEW analysis.load_run WITH (security_invoker = true) AS
SELECT rl.load_id, rl.run_id, r.state, r.started_at, r.finished_at,
       c.total::integer AS issues_all, c.critical::integer AS issues_critical,
       c.major::integer AS issues_major, c.minor::integer AS issues_minor
  FROM analysis.run_load rl
  JOIN analysis.run r ON r.workspace_id = rl.workspace_id AND r.id = rl.run_id
  LEFT JOIN LATERAL (
    SELECT count(*) AS total,
           count(*) FILTER (WHERE i.severity = 'critical') AS critical,
           count(*) FILTER (WHERE i.severity = 'major') AS major,
           count(*) FILTER (WHERE i.severity = 'minor') AS minor
      FROM analysis.issue i
     WHERE i.workspace_id = r.workspace_id AND i.run_id = r.id AND r.state = 'done'
  ) c ON r.state = 'done'
"""
NARROW = """
CREATE VIEW analysis.load_run WITH (security_invoker = true) AS
SELECT rl.load_id, rl.run_id, r.state, r.started_at
  FROM analysis.run_load rl
  JOIN analysis.run r ON r.workspace_id = rl.workspace_id AND r.id = rl.run_id
"""
GRANT = "GRANT SELECT ON analysis.load_run TO cs_app, cs_support"
UPGRADE = [WIDER]
DOWNGRADE = ["DROP VIEW analysis.load_run", NARROW, GRANT]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.3: widens the load's run view with its finish time and issue counts by severity, null until done.
