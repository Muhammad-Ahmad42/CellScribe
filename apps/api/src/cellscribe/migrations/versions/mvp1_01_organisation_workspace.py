from alembic import op

from cellscribe.core.db.rls import force_row_security

revision = "mvp1_01"
down_revision = "mvp0_03"
branch_labels = None
depends_on = None

ORGANISATION = """
CREATE TABLE core.organisation (
  id         uuid PRIMARY KEY,
  name       text NOT NULL CONSTRAINT organisation_name CHECK (length(btrim(name)) > 0),
  kind       text NOT NULL DEFAULT 'operator'
             CONSTRAINT organisation_kind CHECK (kind IN ('operator', 'msp')),
  country    text,
  version    integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
)
"""
WORKSPACE = """
CREATE TABLE core.workspace (
  id              uuid PRIMARY KEY,
  organisation_id uuid NOT NULL REFERENCES core.organisation (id),
  name            text NOT NULL,
  time_zone       text NOT NULL DEFAULT 'UTC',
  data_region     text NOT NULL,
  operator_name   text,
  region          text,
  settings        jsonb NOT NULL DEFAULT '{}',
  version         integer NOT NULL DEFAULT 1,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT workspace_in_organisation UNIQUE (id, organisation_id)
)
"""

UPGRADE = [
    ORGANISATION,
    WORKSPACE,
    "CREATE INDEX workspace_organisation ON core.workspace (organisation_id)",
    *force_row_security("core.organisation"),
    *force_row_security("core.workspace"),
    "GRANT SELECT, INSERT, UPDATE ON core.organisation, core.workspace TO cs_definer",
]
DOWNGRADE = ["DROP TABLE core.workspace", "DROP TABLE core.organisation"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-1: organisations and the tenant root, with forced row-level security and no policy until mvp1_04.
