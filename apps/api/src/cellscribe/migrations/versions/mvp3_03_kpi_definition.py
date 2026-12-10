from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp3_03"
down_revision = "mvp3_02"
branch_labels = None
depends_on = None

AGGREGATIONS = "'ratio', 'sum', 'mean', 'max', 'min', 'availability'"

DEFINITION = f"""
CREATE TABLE kpi.definition (
  workspace_id uuid     NOT NULL REFERENCES core.workspace (id),
  slot         smallint NOT NULL CONSTRAINT definition_slot CHECK (slot > 0),
  code         text     NOT NULL CONSTRAINT definition_code CHECK (length(code) > 0),
  name         text     NOT NULL,
  unit         text     NOT NULL,
  better       text     NOT NULL CONSTRAINT definition_better CHECK (better IN ('higher', 'lower')),
  agg          text     NOT NULL CONSTRAINT definition_agg CHECK (agg IN ({AGGREGATIONS})),
  weight_slot  smallint CONSTRAINT definition_weight_slot CHECK (weight_slot > 0),
  target       real,
  alarm_at     real,
  retired_at   timestamptz,
  version      integer  NOT NULL DEFAULT 1,
  PRIMARY KEY (workspace_id, slot),
  CONSTRAINT definition_code_unique UNIQUE (workspace_id, code)
)
"""

UPGRADE = [DEFINITION, *secure_tenant_table("kpi.definition")]
DOWNGRADE = ["DROP TABLE kpi.definition"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-3: the per-workspace KPI catalogue by slot, with the availability kind and the If-Match version.
