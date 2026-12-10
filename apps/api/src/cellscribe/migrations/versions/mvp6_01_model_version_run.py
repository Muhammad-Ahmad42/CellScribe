from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp6_01"
down_revision = "mvp5_02"
branch_labels = None
depends_on = None

RUN_STATES = "'queued', 'running', 'stopping', 'done', 'failed', 'cancelled', 'superseded'"

MODEL_VERSION = """
CREATE TABLE analysis.model_version (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  kind         text NOT NULL CONSTRAINT model_version_kind CHECK (kind IN ('cause', 'forecast', 'anomaly')),
  version      text NOT NULL,
  status       text NOT NULL CONSTRAINT model_version_status
               CHECK (status IN ('training', 'candidate', 'active', 'retired')),
  metrics      jsonb NOT NULL DEFAULT '{}',
  trained_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT model_version_unique UNIQUE (workspace_id, kind, version)
)
"""
RUN = f"""
CREATE TABLE analysis.run (
  id                 uuid PRIMARY KEY,
  workspace_id       uuid NOT NULL REFERENCES core.workspace (id),
  kind               text NOT NULL CONSTRAINT run_kind CHECK (kind IN ('daily', 'ad_hoc', 'verification')),
  scope_kind         text NOT NULL DEFAULT 'day'
                     CONSTRAINT run_scope_kind CHECK (scope_kind IN ('day', 'scoped')),
  day                date NOT NULL,
  scope              jsonb NOT NULL DEFAULT '{{}}',
  model_versions     jsonb NOT NULL,
  state              text NOT NULL CONSTRAINT run_state CHECK (state IN ({RUN_STATES})),
  failed_step        text,
  started_by         uuid REFERENCES core.app_user (id),
  started_by_message uuid,
  health_score       smallint CONSTRAINT run_health_score CHECK (health_score BETWEEN 0 AND 100),
  superseded_by      uuid,
  started_at         timestamptz NOT NULL DEFAULT now(),
  finished_at        timestamptz,
  CONSTRAINT run_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT run_superseded_by FOREIGN KEY (workspace_id, superseded_by)
    REFERENCES analysis.run (workspace_id, id)
)
"""

UPGRADE = [
    MODEL_VERSION,
    *secure_tenant_table("analysis.model_version"),
    RUN,
    "CREATE INDEX run_day ON analysis.run (workspace_id, day, started_at)",
    *secure_tenant_table("analysis.run"),
]
DOWNGRADE = ["DROP TABLE analysis.run", "DROP TABLE analysis.model_version"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-6: trained model versions and analysis runs with their scope, state, starter and the run replacing them.
