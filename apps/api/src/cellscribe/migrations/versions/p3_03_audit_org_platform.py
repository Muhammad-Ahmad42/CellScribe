from alembic import op

from cellscribe.core.db.audit import append_only, refuse_if_rows
from cellscribe.core.db.rls import force_row_security

revision = "p3_03"
down_revision = "p3_02"
branch_labels = None
depends_on = None

ORG_EVENT = """
CREATE TABLE audit.org_event (
  organisation_id  uuid NOT NULL REFERENCES core.organisation (id),
  seq              bigint NOT NULL,
  at               timestamptz NOT NULL DEFAULT clock_timestamp(),
  actor            text NOT NULL CONSTRAINT org_event_actor CHECK (length(actor) > 0),
  action           text NOT NULL CONSTRAINT org_event_action CHECK (length(action) > 0),
  target           text NOT NULL,
  detail           jsonb NOT NULL DEFAULT '{}',
  ref_workspace_id uuid,
  ref_seq          bigint,
  prev_hash        bytea NOT NULL,
  hash             bytea NOT NULL,
  PRIMARY KEY (organisation_id, seq),
  CONSTRAINT org_event_ref CHECK ((ref_workspace_id IS NULL) = (ref_seq IS NULL)),
  CONSTRAINT org_event_ref_workspace FOREIGN KEY (ref_workspace_id, organisation_id)
    REFERENCES core.workspace (id, organisation_id)
)
"""
PLATFORM_EVENT = """
CREATE TABLE audit.platform_event (
  seq       bigint PRIMARY KEY,
  at        timestamptz NOT NULL DEFAULT clock_timestamp(),
  actor     text NOT NULL CONSTRAINT platform_event_actor CHECK (length(actor) > 0),
  action    text NOT NULL CONSTRAINT platform_event_action CHECK (length(action) > 0),
  target    text NOT NULL,
  detail    jsonb NOT NULL DEFAULT '{}',
  prev_hash bytea NOT NULL,
  hash      bytea NOT NULL
)
"""
ORG_POLICIES = [
    "CREATE POLICY org_event_read ON audit.org_event FOR SELECT TO cs_app "
    "USING (core.is_org_admin(organisation_id))",
    "CREATE POLICY org_event_write ON audit.org_event FOR INSERT TO cs_app "
    "WITH CHECK (core.is_org_admin(organisation_id))",
    "GRANT SELECT, INSERT ON audit.org_event TO cs_app",
]

UPGRADE = [
    ORG_EVENT,
    "CREATE INDEX org_event_ref_index ON audit.org_event (ref_workspace_id, ref_seq) "
    "WHERE ref_workspace_id IS NOT NULL",
    *append_only("audit.org_event", "organisation_id"),
    *force_row_security("audit.org_event"),
    *ORG_POLICIES,
    PLATFORM_EVENT,
    *append_only("audit.platform_event", ""),
    *force_row_security("audit.platform_event"),
]
DOWNGRADE = [
    *refuse_if_rows(["audit.platform_event", "audit.org_event"]),
    "DROP TABLE audit.platform_event",
    "DROP TABLE audit.org_event",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# The organisation chains for their admins, the platform chain closed to logins; no downgrade with rows.
