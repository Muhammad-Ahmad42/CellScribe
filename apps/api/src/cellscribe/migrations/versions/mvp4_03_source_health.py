from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp4_03"
down_revision = "mvp4_02"
branch_labels = None
depends_on = None

SOURCE_HEALTH = """
CREATE TABLE intake.source_health (
  workspace_id uuid NOT NULL,
  source_id    uuid NOT NULL,
  day          date NOT NULL,
  score        smallint NOT NULL CONSTRAINT source_health_score CHECK (score BETWEEN 0 AND 100),
  parts        jsonb NOT NULL DEFAULT '{}',
  computed_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, source_id, day),
  CONSTRAINT source_health_source FOREIGN KEY (workspace_id, source_id)
    REFERENCES intake.source (workspace_id, id)
)
"""

UPGRADE = [SOURCE_HEALTH, *secure_tenant_table("intake.source_health")]
DOWNGRADE = ["DROP TABLE intake.source_health"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-4: the stored data-health score per source and day, recomputed when a load finishes (ADR 0010).
