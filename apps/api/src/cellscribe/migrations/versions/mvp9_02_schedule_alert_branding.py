from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp9_02"
down_revision = "mvp9_01"
branch_labels = None
depends_on = None

SCHEDULE = """
CREATE TABLE delivery.schedule (
  id                uuid PRIMARY KEY,
  workspace_id      uuid NOT NULL,
  name              text NOT NULL CONSTRAINT schedule_name CHECK (length(name) BETWEEN 1 AND 80),
  cadence           text NOT NULL
                    CONSTRAINT schedule_cadence CHECK (cadence IN ('daily', 'weekly', 'monthly')),
  at_local          time NOT NULL,
  weekday           smallint CONSTRAINT schedule_weekday CHECK (weekday BETWEEN 1 AND 7),
  month_day         smallint CONSTRAINT schedule_month_day CHECK (month_day BETWEEN 1 AND 28),
  scope             jsonb NOT NULL DEFAULT '{"groups": "all", "kpis": "all"}',
  recipient_list_id uuid NOT NULL,
  formats           text[] NOT NULL CONSTRAINT schedule_formats
                    CHECK (cardinality(formats) > 0 AND formats <@ ARRAY['xlsx', 'pdf']),
  pdf_theme         text NOT NULL DEFAULT 'light'
                    CONSTRAINT schedule_pdf_theme CHECK (pdf_theme IN ('light', 'dark')),
  waits_for         uuid[] NOT NULL DEFAULT '{}',
  wait_minutes      smallint NOT NULL DEFAULT 90
                    CONSTRAINT schedule_wait CHECK (wait_minutes BETWEEN 0 AND 360),
  next_due_at       timestamptz,
  paused_at         timestamptz,
  paused_by         uuid REFERENCES core.app_user (id),
  created_by        uuid REFERENCES core.app_user (id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  version           integer NOT NULL DEFAULT 1,
  CONSTRAINT schedule_day CHECK ((cadence = 'weekly') = (weekday IS NOT NULL)
                                 AND (cadence = 'monthly') = (month_day IS NOT NULL)),
  CONSTRAINT schedule_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT schedule_list FOREIGN KEY (workspace_id, recipient_list_id)
    REFERENCES delivery.recipient_list (workspace_id, id)
)
"""
ALERT_RULE = """
CREATE TABLE delivery.alert_rule (
  id                uuid PRIMARY KEY,
  workspace_id      uuid NOT NULL,
  group_id          uuid NOT NULL,
  slot              smallint NOT NULL,
  operator          text NOT NULL CONSTRAINT alert_rule_operator CHECK (operator IN ('below', 'above')),
  threshold         double precision NOT NULL CONSTRAINT alert_rule_threshold CHECK (threshold >= 0),
  recipient_list_id uuid NOT NULL,
  state             text NOT NULL DEFAULT 'inside'
                    CONSTRAINT alert_rule_state CHECK (state IN ('inside', 'past')),
  last_fired_at     timestamptz,
  paused_at         timestamptz,
  paused_by         uuid REFERENCES core.app_user (id),
  created_by        uuid REFERENCES core.app_user (id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  version           integer NOT NULL DEFAULT 1,
  CONSTRAINT alert_rule_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT alert_rule_group FOREIGN KEY (workspace_id, group_id)
    REFERENCES net.cell_group (workspace_id, id),
  CONSTRAINT alert_rule_kpi FOREIGN KEY (workspace_id, slot) REFERENCES kpi.definition (workspace_id, slot),
  CONSTRAINT alert_rule_list FOREIGN KEY (workspace_id, recipient_list_id)
    REFERENCES delivery.recipient_list (workspace_id, id)
)
"""
BRANDING = """
CREATE TABLE delivery.branding (
  workspace_id  uuid PRIMARY KEY REFERENCES core.workspace (id),
  display_name  text NOT NULL
                CONSTRAINT branding_display_name CHECK (length(display_name) BETWEEN 2 AND 120),
  logo_key      text,
  logo_mail_key text,
  logo          jsonb,
  updated_by    uuid REFERENCES core.app_user (id),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  version       integer NOT NULL DEFAULT 1,
  CONSTRAINT branding_logo CHECK ((logo_key IS NULL) = (logo IS NULL)
                                  AND (logo_key IS NULL) = (logo_mail_key IS NULL))
)
"""

UPGRADE = [
    SCHEDULE,
    "CREATE INDEX schedule_due ON delivery.schedule (next_due_at) WHERE paused_at IS NULL",
    *secure_tenant_table("delivery.schedule"),
    ALERT_RULE,
    *secure_tenant_table("delivery.alert_rule"),
    BRANDING,
    *secure_tenant_table("delivery.branding", privileges=("SELECT", "INSERT", "UPDATE")),
]
DOWNGRADE = ["DROP TABLE delivery.branding", "DROP TABLE delivery.alert_rule", "DROP TABLE delivery.schedule"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-9: report schedules, group alert rules that fire on a crossing, and the workspace's report branding.
