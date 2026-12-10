from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp5_01"
down_revision = "mvp3_03"
branch_labels = None
depends_on = None

CELL_DAY = """
CREATE TABLE kpi.cell_day (
  workspace_id uuid        NOT NULL,
  cell_id      integer     NOT NULL,
  period_start timestamptz NOT NULL,
  load_id      uuid        NOT NULL,
  val          real[]      NOT NULL,
  num          real[],
  den          real[],
  flags        smallint    NOT NULL DEFAULT 0 CONSTRAINT cell_day_flags CHECK (flags BETWEEN 0 AND 7),
  PRIMARY KEY (workspace_id, cell_id, period_start)
) PARTITION BY RANGE (period_start)
"""

UPGRADE = [
    CELL_DAY,
    "CREATE INDEX cell_day_time ON kpi.cell_day USING brin (period_start)",
    *secure_tenant_table("kpi.cell_day"),
    "SELECT core.create_partitions()",
]
DOWNGRADE = ["DROP TABLE kpi.cell_day"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-5: daily KPI facts, one row per cell and local day with arrays by slot, in monthly partitions.
