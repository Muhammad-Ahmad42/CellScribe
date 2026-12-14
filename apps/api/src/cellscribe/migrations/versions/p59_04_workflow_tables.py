from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_04"
down_revision = "p59_03"
branch_labels = None
depends_on = None

ISSUE_STATE = """
CREATE TABLE workflow.issue_state (
  id               uuid PRIMARY KEY,
  workspace_id     uuid NOT NULL REFERENCES core.workspace (id),
  issue_id         uuid NOT NULL,
  state            text NOT NULL CONSTRAINT issue_state_state
                        CHECK (state IN ('new', 'acknowledged', 'in_progress', 'dismissed', 'resolved')),
  dismissal_reason text,
  owner_id         uuid REFERENCES core.app_user (id),
  version          integer NOT NULL DEFAULT 1,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  updated_by       uuid REFERENCES core.app_user (id),
  CONSTRAINT issue_state_once UNIQUE (workspace_id, issue_id),
  CONSTRAINT issue_state_issue FOREIGN KEY (workspace_id, issue_id)
    REFERENCES analysis.issue (workspace_id, id)
)
"""
CHANGE = """
CREATE TABLE workflow.change (
  id               uuid PRIMARY KEY,
  workspace_id     uuid NOT NULL REFERENCES core.workspace (id),
  case_id          uuid,
  title            text NOT NULL CONSTRAINT change_title CHECK (length(title) > 0),
  kind             text NOT NULL CONSTRAINT change_kind
                        CHECK (kind IN ('parameter', 'hardware', 'software', 'other')),
  cell_ids         integer[] NOT NULL,
  applied_at       timestamptz NOT NULL,
  window_before    smallint NOT NULL DEFAULT 7 CONSTRAINT change_before
                        CHECK (window_before BETWEEN 1 AND 60),
  window_after     smallint NOT NULL DEFAULT 7 CONSTRAINT change_after
                        CHECK (window_after BETWEEN 1 AND 60),
  rollback_plan    text,
  status           text NOT NULL DEFAULT 'registered' CONSTRAINT change_status
                        CHECK (status IN ('draft', 'registered', 'verifying', 'verified', 'rolled_back')),
  created_by       uuid REFERENCES core.app_user (id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT change_in_workspace UNIQUE (workspace_id, id)
)
"""
VERIFICATION = """
CREATE TABLE workflow.verification (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  change_id    uuid NOT NULL,
  verdict      text NOT NULL CONSTRAINT verification_verdict
                    CHECK (verdict IN ('improved', 'no_change', 'worse', 'inconclusive')),
  source       text NOT NULL CONSTRAINT verification_source CHECK (source IN ('oss', 'field', 'both')),
  window_start date NOT NULL,
  window_end   date NOT NULL,
  summary      jsonb NOT NULL DEFAULT '{}',
  run_id       uuid,
  computed_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT verification_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT verification_change FOREIGN KEY (workspace_id, change_id)
    REFERENCES workflow.change (workspace_id, id)
)
"""
TICKET_LINK = """
CREATE TABLE workflow.ticket_link (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  case_id      uuid,
  issue_id     uuid,
  system       text NOT NULL CONSTRAINT ticket_link_system CHECK (system IN ('jira', 'servicenow', 'other')),
  external_ref text NOT NULL,
  sync_state   text NOT NULL DEFAULT 'open' CONSTRAINT ticket_link_state
                    CHECK (sync_state IN ('open', 'synced', 'closed', 'failed')),
  synced_at    timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ticket_link_once UNIQUE (workspace_id, system, external_ref)
)
"""
UPGRADE = [
    ISSUE_STATE,
    "CREATE INDEX issue_state_by_state ON workflow.issue_state (workspace_id, state)",
    *secure_tenant_table("workflow.issue_state"),
    CHANGE,
    "CREATE INDEX change_applied ON workflow.change (workspace_id, applied_at DESC)",
    *secure_tenant_table("workflow.change"),
    VERIFICATION,
    "CREATE INDEX verification_change ON workflow.verification (workspace_id, change_id, computed_at DESC)",
    *secure_tenant_table("workflow.verification"),
    TICKET_LINK,
    *secure_tenant_table("workflow.ticket_link"),
]
DOWNGRADE = [
    "DROP TABLE workflow.ticket_link",
    "DROP TABLE workflow.verification",
    "DROP TABLE workflow.change",
    "DROP TABLE workflow.issue_state",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 workflow: worklist triage state, registered changes, their verifications and ticket links.
