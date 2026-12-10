from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import REPORT_KINDS, REPORT_STATUSES, sql_list

revision = "mvp9_03"
down_revision = "mvp9_02"
branch_labels = None
depends_on = None

REPORT = f"""
CREATE TABLE delivery.report (
  id                uuid PRIMARY KEY,
  workspace_id      uuid NOT NULL,
  kind              text NOT NULL CONSTRAINT report_kind CHECK (kind IN ({sql_list(REPORT_KINDS)})),
  title             text NOT NULL CONSTRAINT report_title CHECK (length(title) > 0),
  period_start      date NOT NULL,
  period_end        date NOT NULL,
  scope             jsonb NOT NULL DEFAULT '{{}}',
  status            text NOT NULL DEFAULT 'generating'
                    CONSTRAINT report_status CHECK (status IN ({sql_list(REPORT_STATUSES)})),
  failure_stage     text CONSTRAINT report_failure_stage CHECK (failure_stage IN ('build', 'delivery')),
  failure_reason    text,
  run_id            uuid,
  schedule_id       uuid,
  recipient_list_id uuid,
  structure         jsonb,
  structure_version smallint,
  branding          jsonb,
  xlsx_key          text,
  pdf_key           text,
  health_score      smallint CONSTRAINT report_health_score CHECK (health_score BETWEEN 0 AND 100),
  created_by        uuid REFERENCES core.app_user (id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  built_at          timestamptz,
  sent_at           timestamptz,
  failed_at         timestamptz,
  version           integer NOT NULL DEFAULT 1,
  CONSTRAINT report_period CHECK (period_end >= period_start),
  CONSTRAINT report_failure
    CHECK ((status = 'failed') = (failure_stage IS NOT NULL AND failed_at IS NOT NULL)),
  CONSTRAINT report_structure CHECK ((structure IS NULL) = (structure_version IS NULL)),
  CONSTRAINT report_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT report_run FOREIGN KEY (workspace_id, run_id) REFERENCES analysis.run (workspace_id, id),
  CONSTRAINT report_schedule FOREIGN KEY (workspace_id, schedule_id)
    REFERENCES delivery.schedule (workspace_id, id),
  CONSTRAINT report_list FOREIGN KEY (workspace_id, recipient_list_id)
    REFERENCES delivery.recipient_list (workspace_id, id)
)
"""
REPORT_RUN = """
CREATE TABLE delivery.report_run (
  workspace_id uuid NOT NULL,
  report_id    uuid NOT NULL,
  run_id       uuid NOT NULL,
  PRIMARY KEY (report_id, run_id),
  CONSTRAINT report_run_report FOREIGN KEY (workspace_id, report_id)
    REFERENCES delivery.report (workspace_id, id),
  CONSTRAINT report_run_run FOREIGN KEY (workspace_id, run_id) REFERENCES analysis.run (workspace_id, id)
)
"""

UPGRADE = [
    REPORT,
    "CREATE INDEX report_recent ON delivery.report (workspace_id, created_at)",
    *secure_tenant_table("delivery.report", privileges=("SELECT", "INSERT", "UPDATE")),
    REPORT_RUN,
    *secure_tenant_table("delivery.report_run", privileges=("SELECT", "INSERT")),
]
DOWNGRADE = ["DROP TABLE delivery.report_run", "DROP TABLE delivery.report"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-9: compiled reports with one status, the structure built once, their files, and the runs they read.
