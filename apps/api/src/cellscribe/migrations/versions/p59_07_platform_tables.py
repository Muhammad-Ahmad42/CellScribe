from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_07"
down_revision = "p59_06"
branch_labels = None
depends_on = None

API_KEY = """
CREATE TABLE core.api_key (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  name         text NOT NULL CONSTRAINT api_key_name CHECK (length(name) BETWEEN 1 AND 200),
  prefix       text NOT NULL,
  key_hash     bytea NOT NULL CONSTRAINT api_key_hash UNIQUE,
  scopes       text[] NOT NULL,
  created_by   uuid REFERENCES core.app_user (id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz,
  last_used_at timestamptz,
  revoked_at   timestamptz
)
"""
INTEGRATION = """
CREATE TABLE core.integration (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  kind         text NOT NULL CONSTRAINT integration_kind
                    CHECK (kind IN ('slack', 'teams', 'jira', 'servicenow', 'graph', 'gmail', 'sftp')),
  name         text NOT NULL CONSTRAINT integration_name CHECK (length(name) BETWEEN 1 AND 200),
  config       jsonb NOT NULL DEFAULT '{}',
  secret_enc   bytea,
  state        text NOT NULL DEFAULT 'connected' CONSTRAINT integration_state
                    CHECK (state IN ('connected', 'error', 'disabled')),
  last_error   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT integration_name_once UNIQUE (workspace_id, kind, name)
)
"""
WEBHOOK = """
CREATE TABLE delivery.webhook (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  url          text NOT NULL CONSTRAINT webhook_url CHECK (url LIKE 'https://%'),
  secret_enc   bytea NOT NULL,
  events       text[] NOT NULL,
  active       boolean NOT NULL DEFAULT true,
  created_by   uuid REFERENCES core.app_user (id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT webhook_in_workspace UNIQUE (workspace_id, id)
)
"""
WEBHOOK_DELIVERY = """
CREATE TABLE delivery.webhook_delivery (
  id              uuid PRIMARY KEY,
  workspace_id    uuid NOT NULL REFERENCES core.workspace (id),
  webhook_id      uuid NOT NULL,
  event_kind      text NOT NULL,
  status          text NOT NULL DEFAULT 'pending' CONSTRAINT webhook_delivery_status
                       CHECK (status IN ('pending', 'delivered', 'failed')),
  attempt         smallint NOT NULL DEFAULT 0,
  response_status smallint,
  next_attempt_at timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  delivered_at    timestamptz,
  CONSTRAINT webhook_delivery_hook FOREIGN KEY (workspace_id, webhook_id)
    REFERENCES delivery.webhook (workspace_id, id) ON DELETE CASCADE
)
"""
LOOKUP = """
CREATE FUNCTION core.api_key_lookup(p_key_hash bytea)
  RETURNS TABLE (workspace_id uuid, key_id uuid, scopes text[], state text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT k.workspace_id, k.id, k.scopes,
             CASE WHEN k.revoked_at IS NOT NULL THEN 'revoked'
                  WHEN k.expires_at IS NOT NULL AND k.expires_at <= now() THEN 'expired'
                  ELSE 'active' END
        FROM core.api_key k WHERE k.key_hash = p_key_hash $$
"""
UPGRADE = [
    API_KEY,
    "CREATE INDEX api_key_workspace ON core.api_key (workspace_id, created_at DESC)",
    *secure_tenant_table("core.api_key"),
    "GRANT SELECT, UPDATE ON core.api_key TO cs_definer",
    INTEGRATION,
    *secure_tenant_table("core.integration"),
    WEBHOOK,
    *secure_tenant_table("delivery.webhook"),
    WEBHOOK_DELIVERY,
    "CREATE INDEX delivery_due ON delivery.webhook_delivery (next_attempt_at) WHERE status = 'pending'",
    "CREATE INDEX delivery_by_hook ON delivery.webhook_delivery (workspace_id, webhook_id, created_at DESC)",
    *secure_tenant_table("delivery.webhook_delivery"),
    LOOKUP,
    "REVOKE ALL ON FUNCTION core.api_key_lookup(bytea) FROM PUBLIC",
    "GRANT EXECUTE ON FUNCTION core.api_key_lookup(bytea) TO cs_app",
    "ALTER FUNCTION core.api_key_lookup(bytea) OWNER TO cs_definer",
]
DOWNGRADE = [
    "DROP FUNCTION core.api_key_lookup(bytea)",
    "DROP TABLE delivery.webhook_delivery",
    "DROP TABLE delivery.webhook",
    "DROP TABLE core.integration",
    "DROP TABLE core.api_key",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 platform: API keys with a closed lookup, integrations, webhooks and their delivery attempts.
