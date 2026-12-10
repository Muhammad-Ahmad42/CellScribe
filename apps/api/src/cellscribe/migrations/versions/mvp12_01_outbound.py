from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp12_01"
down_revision = "mvp11_02"
branch_labels = None
depends_on = None

OUTBOUND_STATES = "'queued', 'sending', 'sent', 'failed', 'bounced', 'suppressed'"

OUTBOUND = f"""
CREATE TABLE delivery.outbound (
  id                  uuid PRIMARY KEY,
  workspace_id        uuid REFERENCES core.workspace (id),
  organisation_id     uuid NOT NULL REFERENCES core.organisation (id),
  channel             text NOT NULL DEFAULT 'email'
                      CONSTRAINT outbound_channel CHECK (channel IN ('email', 'chat', 'ticket')),
  template            text NOT NULL CONSTRAINT outbound_template CHECK (length(template) > 0),
  address             text NOT NULL CONSTRAINT outbound_address CHECK (length(address) BETWEEN 3 AND 254),
  subject             text,
  list_id             uuid,
  report_id           uuid,
  agent_run_id        uuid,
  invitation_id       uuid,
  alert_rule_id       uuid,
  approval_id         uuid,
  state               text NOT NULL DEFAULT 'queued'
                      CONSTRAINT outbound_state CHECK (state IN ({OUTBOUND_STATES})),
  attempts            smallint NOT NULL DEFAULT 0 CONSTRAINT outbound_attempts CHECK (attempts >= 0),
  message_id          text,
  provider_message_id text,
  last_error          text,
  queued_at           timestamptz NOT NULL DEFAULT now(),
  sent_at             timestamptz,
  failed_at           timestamptz,
  CONSTRAINT outbound_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT outbound_organisation FOREIGN KEY (workspace_id, organisation_id)
    REFERENCES core.workspace (id, organisation_id),
  CONSTRAINT outbound_list FOREIGN KEY (workspace_id, list_id)
    REFERENCES delivery.recipient_list (workspace_id, id),
  CONSTRAINT outbound_report FOREIGN KEY (workspace_id, report_id)
    REFERENCES delivery.report (workspace_id, id),
  CONSTRAINT outbound_agent_run FOREIGN KEY (workspace_id, agent_run_id)
    REFERENCES agent.agent_run (workspace_id, id),
  CONSTRAINT outbound_invitation FOREIGN KEY (organisation_id, invitation_id)
    REFERENCES core.invitation (organisation_id, id),
  CONSTRAINT outbound_alert_rule FOREIGN KEY (workspace_id, alert_rule_id)
    REFERENCES delivery.alert_rule (workspace_id, id),
  CONSTRAINT outbound_approval FOREIGN KEY (workspace_id, approval_id)
    REFERENCES workflow.approval (workspace_id, id)
)
"""
ORGANISATION_READ = """
CREATE POLICY outbound_organisation_read ON delivery.outbound FOR SELECT TO cs_app
  USING (workspace_id IS NULL AND core.is_org_admin(organisation_id))
"""
SUPPRESSION = """
CREATE TABLE delivery.suppression (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  address      text NOT NULL CONSTRAINT suppression_address CHECK (address = lower(address)),
  reason       text NOT NULL CONSTRAINT suppression_reason CHECK (length(reason) > 0),
  outbound_id  uuid,
  added_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, address),
  CONSTRAINT suppression_outbound FOREIGN KEY (workspace_id, outbound_id)
    REFERENCES delivery.outbound (workspace_id, id)
)
"""

UPGRADE = [
    "ALTER TABLE core.invitation ADD CONSTRAINT invitation_in_organisation UNIQUE (organisation_id, id)",
    "ALTER TABLE workflow.approval ADD CONSTRAINT approval_in_workspace UNIQUE (workspace_id, id)",
    OUTBOUND,
    "CREATE UNIQUE INDEX outbound_reply_once ON delivery.outbound (agent_run_id, address) "
    "WHERE agent_run_id IS NOT NULL",
    "CREATE UNIQUE INDEX outbound_report_once ON delivery.outbound (report_id, address) "
    "WHERE report_id IS NOT NULL",
    "CREATE INDEX outbound_recent ON delivery.outbound (workspace_id, queued_at)",
    "CREATE INDEX outbound_organisation_recent ON delivery.outbound (organisation_id, queued_at) "
    "WHERE workspace_id IS NULL",
    *secure_tenant_table("delivery.outbound", privileges=("SELECT", "INSERT", "UPDATE")),
    ORGANISATION_READ,
    "GRANT INSERT ON delivery.outbound TO cs_definer",
    SUPPRESSION,
    *secure_tenant_table("delivery.suppression", privileges=("SELECT", "INSERT")),
]
DOWNGRADE = [
    "DROP TABLE delivery.suppression",
    "DROP TABLE delivery.outbound",
    "ALTER TABLE workflow.approval DROP CONSTRAINT approval_in_workspace",
    "ALTER TABLE core.invitation DROP CONSTRAINT invitation_in_organisation",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-12: one outbound row per address with typed links, organisation emails for their admins, and bounces.
