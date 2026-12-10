from alembic import op

from cellscribe.core.db.rls import force_row_security

revision = "mvp1_02"
down_revision = "mvp1_01"
branch_labels = None
depends_on = None

APP_USER = """
CREATE TABLE core.app_user (
  id             uuid PRIMARY KEY,
  issuer         text NOT NULL,
  idp_subject    text NOT NULL,
  email          text NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  display_name   text NOT NULL,
  locale         text NOT NULL DEFAULT 'en',
  is_support     boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT app_user_subject UNIQUE (issuer, idp_subject)
)
"""

UPGRADE = [
    APP_USER,
    "CREATE UNIQUE INDEX app_user_email ON core.app_user (lower(email))",
    *force_row_security("core.app_user"),
    "GRANT SELECT, INSERT, UPDATE ON core.app_user TO cs_definer",
]
DOWNGRADE = ["DROP TABLE core.app_user"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-1: users keyed by issuer and subject, with the verified-email flag and the support mark.
