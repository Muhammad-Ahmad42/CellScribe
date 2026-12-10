from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import APPROVAL_SUBJECT_TYPES, sql_list

revision = "mvp7_02"
down_revision = "mvp7_01"
branch_labels = None
depends_on = None

SUBJECT_TYPES = sql_list(APPROVAL_SUBJECT_TYPES)

APPROVER_GROUP = """
CREATE TABLE workflow.approver_group (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  name         text NOT NULL CONSTRAINT approver_group_name CHECK (length(name) > 0),
  version      integer NOT NULL DEFAULT 1,
  CONSTRAINT approver_group_name_unique UNIQUE (workspace_id, name),
  CONSTRAINT approver_group_in_workspace UNIQUE (workspace_id, id)
)
"""
APPROVER_GROUP_MEMBER = """
CREATE TABLE workflow.approver_group_member (
  group_id     uuid NOT NULL,
  workspace_id uuid NOT NULL,
  user_id      uuid NOT NULL REFERENCES core.app_user (id),
  PRIMARY KEY (group_id, user_id),
  CONSTRAINT approver_group_member_group FOREIGN KEY (workspace_id, group_id)
    REFERENCES workflow.approver_group (workspace_id, id)
)
"""
APPROVER_ASSIGNMENT = f"""
CREATE TABLE workflow.approver_assignment (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  subject_type text NOT NULL
               CONSTRAINT approver_assignment_type CHECK (subject_type IN ({SUBJECT_TYPES})),
  user_id      uuid REFERENCES core.app_user (id),
  group_id     uuid,
  position     smallint NOT NULL DEFAULT 1 CONSTRAINT approver_assignment_position CHECK (position > 0),
  CONSTRAINT approver_assignment_one CHECK (num_nonnulls(user_id, group_id) = 1),
  CONSTRAINT approver_assignment_user UNIQUE (workspace_id, subject_type, user_id),
  CONSTRAINT approver_assignment_group_once UNIQUE (workspace_id, subject_type, group_id),
  CONSTRAINT approver_assignment_group FOREIGN KEY (workspace_id, group_id)
    REFERENCES workflow.approver_group (workspace_id, id)
)
"""
COMPLAINT_ROTA = """
CREATE TABLE workflow.complaint_rota (
  workspace_id     uuid NOT NULL REFERENCES core.workspace (id),
  user_id          uuid NOT NULL REFERENCES core.app_user (id),
  position         smallint NOT NULL CONSTRAINT complaint_rota_position CHECK (position > 0),
  last_assigned_at timestamptz,
  PRIMARY KEY (workspace_id, user_id)
)
"""

UPGRADE = [
    APPROVER_GROUP,
    *secure_tenant_table("workflow.approver_group"),
    APPROVER_GROUP_MEMBER,
    *secure_tenant_table("workflow.approver_group_member"),
    APPROVER_ASSIGNMENT,
    *secure_tenant_table("workflow.approver_assignment"),
    COMPLAINT_ROTA,
    *secure_tenant_table("workflow.complaint_rota"),
]
DOWNGRADE = [
    "DROP TABLE workflow.complaint_rota",
    "DROP TABLE workflow.approver_assignment",
    "DROP TABLE workflow.approver_group_member",
    "DROP TABLE workflow.approver_group",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-7: named approver groups and their members, approvers per item type, and the complaint rota.
