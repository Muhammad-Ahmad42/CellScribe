from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp3_02"
down_revision = "mvp3_01"
branch_labels = None
depends_on = None

CELL_GROUP = """
CREATE TABLE net.cell_group (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  kind         text NOT NULL
               CONSTRAINT cell_group_kind CHECK (kind IN ('region', 'cluster', 'vendor', 'custom')),
  name         text NOT NULL CONSTRAINT cell_group_name CHECK (length(name) > 0),
  CONSTRAINT cell_group_name_unique UNIQUE (workspace_id, kind, name),
  CONSTRAINT cell_group_in_workspace UNIQUE (workspace_id, id)
)
"""
GROUP_MEMBER = """
CREATE TABLE net.group_member (
  workspace_id uuid NOT NULL,
  group_id     uuid NOT NULL,
  cell_id      integer NOT NULL,
  PRIMARY KEY (group_id, cell_id),
  CONSTRAINT group_member_group FOREIGN KEY (workspace_id, group_id)
    REFERENCES net.cell_group (workspace_id, id),
  CONSTRAINT group_member_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id)
)
"""

UPGRADE = [
    CELL_GROUP,
    *secure_tenant_table("net.cell_group"),
    GROUP_MEMBER,
    "CREATE INDEX group_member_cell ON net.group_member (workspace_id, cell_id)",
    *secure_tenant_table("net.group_member"),
]
DOWNGRADE = ["DROP TABLE net.group_member", "DROP TABLE net.cell_group"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-3: regions, clusters, vendors and custom groups, and which cells of the same workspace belong to each.
