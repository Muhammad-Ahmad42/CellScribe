from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.rls import force_row_security, secure_tenant_table

revision = "p59_08"
down_revision = "p59_07"
branch_labels = None
depends_on = None

HEAD = "LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp"
PLAN = """
CREATE TABLE commercial.plan (
  id         uuid PRIMARY KEY,
  code       text NOT NULL CONSTRAINT plan_code UNIQUE,
  name       text NOT NULL,
  limits     jsonb NOT NULL DEFAULT '{}',
  features   text[] NOT NULL DEFAULT '{}',
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
)
"""
SUBSCRIPTION = """
CREATE TABLE commercial.subscription (
  id              uuid PRIMARY KEY,
  organisation_id uuid NOT NULL REFERENCES core.organisation (id) CONSTRAINT subscription_org UNIQUE,
  plan_id         uuid NOT NULL REFERENCES commercial.plan (id),
  status          text NOT NULL CONSTRAINT subscription_status
                       CHECK (status IN ('trial', 'active', 'past_due', 'cancelled')),
  term_start      date NOT NULL,
  term_end        date,
  billing_ref     text,
  updated_at      timestamptz NOT NULL DEFAULT now()
)
"""
LICENCE = """
CREATE TABLE commercial.licence (
  id              uuid PRIMARY KEY,
  organisation_id uuid NOT NULL REFERENCES core.organisation (id),
  payload         text NOT NULL,
  signature       bytea NOT NULL,
  issued_at       timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL,
  revoked_at      timestamptz
)
"""
BILLING_EVENT = """
CREATE TABLE commercial.billing_event (
  id                uuid PRIMARY KEY,
  organisation_id   uuid REFERENCES core.organisation (id),
  provider_event_id text NOT NULL CONSTRAINT billing_event_once UNIQUE,
  kind              text NOT NULL,
  payload           jsonb NOT NULL,
  received_at       timestamptz NOT NULL DEFAULT now(),
  processed_at      timestamptz
)
"""
USAGE_DAY = """
CREATE TABLE commercial.usage_day (
  workspace_id  uuid NOT NULL REFERENCES core.workspace (id),
  day           date NOT NULL,
  active_cells  integer NOT NULL DEFAULT 0,
  reports       integer NOT NULL DEFAULT 0,
  model_tokens  bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (workspace_id, day)
)
"""
SUBSCRIPTION_FN = """
CREATE FUNCTION commercial.workspace_subscription()
  RETURNS TABLE (plan_code text, plan_name text, limits jsonb, features text[], status text,
                 term_start date, term_end date) @HEAD@
AS $$ SELECT p.code, p.name, p.limits, p.features, s.status, s.term_start, s.term_end
        FROM core.workspace w JOIN commercial.subscription s ON s.organisation_id = w.organisation_id
        JOIN commercial.plan p ON p.id = s.plan_id
       WHERE w.id = core.current_workspace() AND core.is_member(w.id) $$
"""
LICENCE_FN = """
CREATE FUNCTION commercial.workspace_licence()
  RETURNS TABLE (licence_id uuid, payload text, signature bytea, issued_at timestamptz,
                 expires_at timestamptz, revoked_at timestamptz) @HEAD@
AS $$ SELECT l.id, l.payload, l.signature, l.issued_at, l.expires_at, l.revoked_at
        FROM core.workspace w JOIN commercial.licence l ON l.organisation_id = w.organisation_id
       WHERE w.id = core.current_workspace() AND core.is_member(w.id)
       ORDER BY l.issued_at DESC LIMIT 1 $$
"""
FUNCTIONS = {
    "commercial.workspace_subscription()": SUBSCRIPTION_FN,
    "commercial.workspace_licence()": LICENCE_FN,
}
UPGRADE = [
    PLAN,
    "GRANT SELECT ON commercial.plan TO cs_app",
    "GRANT SELECT, INSERT, UPDATE ON commercial.plan TO cs_definer",
    SUBSCRIPTION,
    LICENCE,
    BILLING_EVENT,
    *(
        statement
        for table in ("subscription", "licence", "billing_event")
        for statement in (
            *force_row_security(f"commercial.{table}"),
            f"GRANT SELECT, INSERT, UPDATE ON commercial.{table} TO cs_definer",
        )
    ),
    USAGE_DAY,
    *secure_tenant_table("commercial.usage_day"),
]
DOWNGRADE = ["DROP TABLE commercial.usage_day", "DROP TABLE commercial.billing_event"]
DOWNGRADE += [
    "DROP TABLE commercial.licence",
    "DROP TABLE commercial.subscription",
    "DROP TABLE commercial.plan",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)
    for signature, body in FUNCTIONS.items():
        op.execute(body.replace("@HEAD@", HEAD))
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 commercial: plans, subscriptions, licences, billing events, daily usage, and closed readers.
