from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_06"
down_revision = "p59_05"
branch_labels = None
depends_on = None

TEST_PLAN = """
CREATE TABLE field.test_plan (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  name         text NOT NULL CONSTRAINT test_plan_name CHECK (length(name) > 0),
  steps        jsonb NOT NULL DEFAULT '[]',
  version      integer NOT NULL DEFAULT 1,
  created_by   uuid REFERENCES core.app_user (id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  archived_at  timestamptz,
  CONSTRAINT test_plan_in_workspace UNIQUE (workspace_id, id)
)
"""
VISIT = """
CREATE TABLE field.visit (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  assignee_id  uuid REFERENCES core.app_user (id),
  title        text NOT NULL CONSTRAINT visit_title CHECK (length(title) > 0),
  origin       text NOT NULL DEFAULT 'manual' CONSTRAINT visit_origin
                    CHECK (origin IN ('manual', 'case', 'complaint', 'change')),
  case_id      uuid,
  change_id    uuid,
  site_id      uuid,
  cell_ids     integer[] NOT NULL DEFAULT '{}',
  state        text NOT NULL DEFAULT 'assigned' CONSTRAINT visit_state
                    CHECK (state IN ('assigned', 'in_progress', 'done', 'cancelled')),
  due_on       date,
  created_by   uuid REFERENCES core.app_user (id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT visit_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT visit_change FOREIGN KEY (workspace_id, change_id) REFERENCES workflow.change (workspace_id, id),
  CONSTRAINT visit_site FOREIGN KEY (workspace_id, site_id) REFERENCES net.site (workspace_id, id)
)
"""
SESSION = """
CREATE TABLE field.session (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  visit_id     uuid,
  device_id    uuid NOT NULL REFERENCES field.device (id),
  plan_id      uuid,
  state        text NOT NULL DEFAULT 'recording' CONSTRAINT session_state
                    CHECK (state IN ('recording', 'finished', 'uploaded')),
  started_at   timestamptz NOT NULL,
  ended_at     timestamptz,
  CONSTRAINT session_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT session_visit FOREIGN KEY (workspace_id, visit_id) REFERENCES field.visit (workspace_id, id),
  CONSTRAINT session_plan FOREIGN KEY (workspace_id, plan_id) REFERENCES field.test_plan (workspace_id, id)
)
"""
SAMPLE = """
CREATE TABLE field.sample (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  session_id   uuid NOT NULL,
  taken_at     timestamptz NOT NULL,
  lat          double precision CONSTRAINT sample_lat CHECK (lat BETWEEN -90 AND 90),
  lon          double precision CONSTRAINT sample_lon CHECK (lon BETWEEN -180 AND 180),
  tech         text CONSTRAINT sample_tech CHECK (tech IN ('NR', 'LTE', 'UMTS', 'GSM')),
  pci          integer,
  rsrp         real,
  rsrq         real,
  sinr         real,
  extra        jsonb NOT NULL DEFAULT '{}',
  CONSTRAINT sample_session FOREIGN KEY (workspace_id, session_id) REFERENCES field.session (workspace_id, id)
)
"""
TEST_RESULT = """
CREATE TABLE field.test_result (
  id            uuid PRIMARY KEY,
  workspace_id  uuid NOT NULL REFERENCES core.workspace (id),
  session_id    uuid NOT NULL,
  kind          text NOT NULL CONSTRAINT test_result_kind CHECK (kind IN ('speed', 'latency', 'web')),
  started_at    timestamptz NOT NULL,
  download_kbps real,
  upload_kbps   real,
  latency_ms    real,
  details       jsonb NOT NULL DEFAULT '{}',
  CONSTRAINT test_result_session FOREIGN KEY (workspace_id, session_id)
    REFERENCES field.session (workspace_id, id)
)
"""
UPGRADE = [
    TEST_PLAN,
    *secure_tenant_table("field.test_plan"),
    VISIT,
    "CREATE INDEX visit_assignee ON field.visit (workspace_id, assignee_id, state)",
    *secure_tenant_table("field.visit"),
    SESSION,
    "CREATE INDEX session_visit ON field.session (workspace_id, visit_id)",
    *secure_tenant_table("field.session"),
    SAMPLE,
    "CREATE INDEX sample_session ON field.sample (workspace_id, session_id, taken_at)",
    *secure_tenant_table("field.sample"),
    TEST_RESULT,
    "CREATE INDEX test_result_session ON field.test_result (workspace_id, session_id)",
    *secure_tenant_table("field.test_result"),
]
DOWNGRADE = [
    f"DROP TABLE field.{name}" for name in ("test_result", "sample", "session", "visit", "test_plan")
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 field: test plans, visits, recording sessions, radio samples and test results.
