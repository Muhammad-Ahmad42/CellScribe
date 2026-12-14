from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_01"
down_revision = "p58_12"
branch_labels = None
depends_on = None

DEVICE = """
CREATE TABLE field.device (
  id            uuid PRIMARY KEY,
  workspace_id  uuid NOT NULL REFERENCES core.workspace (id),
  user_id       uuid NOT NULL REFERENCES core.app_user (id),
  token_hash    bytea NOT NULL CONSTRAINT device_token_hash UNIQUE,
  public_key    bytea,
  model         text NOT NULL CONSTRAINT device_model CHECK (length(model) BETWEEN 1 AND 500),
  os_version    text NOT NULL CONSTRAINT device_os_version CHECK (length(os_version) BETWEEN 1 AND 64),
  app_version   text NOT NULL CONSTRAINT device_app_version CHECK (length(app_version) BETWEEN 5 AND 32),
  platform      text NOT NULL CONSTRAINT device_platform CHECK (platform IN ('android', 'ios')),
  enrolled_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at  timestamptz,
  revoked_at    timestamptz,
  revoked_by    uuid REFERENCES core.app_user (id),
  revoke_reason text CONSTRAINT device_revoke_reason
                     CHECK (revoke_reason IN ('admin', 'sign_out', 'membership_ended')),
  created_at    timestamptz NOT NULL DEFAULT now()
)
"""
ENROLMENT_CODE = """
CREATE TABLE field.enrolment_code (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  user_id      uuid NOT NULL REFERENCES core.app_user (id),
  code_hash    bytea NOT NULL CONSTRAINT enrolment_code_hash UNIQUE,
  issued_by    uuid NOT NULL REFERENCES core.app_user (id),
  issued_at    timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL,
  used_at      timestamptz,
  device_id    uuid REFERENCES field.device (id),
  CONSTRAINT enrolment_code_window CHECK (expires_at > issued_at)
)
"""
UPGRADE = [
    DEVICE,
    "CREATE INDEX device_owner ON field.device (workspace_id, user_id)",
    "CREATE INDEX device_live ON field.device (workspace_id, last_used_at) WHERE revoked_at IS NULL",
    *secure_tenant_table("field.device", privileges=("SELECT",)),
    ENROLMENT_CODE,
    "CREATE INDEX enrolment_code_owner ON field.enrolment_code (workspace_id, user_id)",
    *secure_tenant_table("field.enrolment_code", privileges=(), support_read=False),
    "GRANT SELECT, INSERT, UPDATE ON field.device TO cs_definer",
    "GRANT SELECT, INSERT, UPDATE, DELETE ON field.enrolment_code TO cs_definer",
]
DOWNGRADE = ["DROP TABLE field.enrolment_code", "DROP TABLE field.device"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 devices: field.device with its token hash and revocation, and the hashed one-time enrolment code.
