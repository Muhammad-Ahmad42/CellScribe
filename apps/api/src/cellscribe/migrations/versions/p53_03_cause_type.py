from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import FAULT_FAMILIES, sql_list

revision = "p53_03"
down_revision = "p53_02"
branch_labels = None
depends_on = None

FAMILIES = sql_list(FAULT_FAMILIES)
CAUSE_TYPE = f"""
CREATE TABLE analysis.cause_type (
  id           uuid PRIMARY KEY,
  workspace_id uuid     NOT NULL REFERENCES core.workspace (id),
  code         text     NOT NULL CONSTRAINT cause_type_code CHECK (length(code) > 0),
  family       text     NOT NULL CONSTRAINT cause_type_family CHECK (family IN ({FAMILIES})),
  name         text     NOT NULL CONSTRAINT cause_type_name CHECK (length(name) > 0),
  position     smallint NOT NULL DEFAULT 0 CONSTRAINT cause_type_position CHECK (position >= 0),
  retired_at   timestamptz,
  version      integer  NOT NULL DEFAULT 1,
  CONSTRAINT cause_type_code_unique UNIQUE (workspace_id, code),
  CONSTRAINT cause_type_in_workspace UNIQUE (workspace_id, id)
)
"""
UPGRADE = [CAUSE_TYPE, *secure_tenant_table("analysis.cause_type")]
DOWNGRADE = ["DROP TABLE analysis.cause_type"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.3: the per-workspace catalogue of cause types, by code and family.
