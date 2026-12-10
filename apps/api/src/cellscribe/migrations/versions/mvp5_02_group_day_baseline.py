from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp5_02"
down_revision = "mvp5_01"
branch_labels = None
depends_on = None

GROUP_DAY = """
CREATE TABLE kpi.group_day (
  workspace_id uuid      NOT NULL,
  group_id     uuid      NOT NULL,
  day          date      NOT NULL,
  val          real[]    NOT NULL,
  num          real[],
  den          real[],
  cells_total  integer   NOT NULL CONSTRAINT group_day_cells_total CHECK (cells_total >= 0),
  cells_used   integer[] NOT NULL,
  computed_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, group_id, day),
  CONSTRAINT group_day_group FOREIGN KEY (workspace_id, group_id) REFERENCES net.cell_group (workspace_id, id)
)
"""
BASELINE = """
CREATE TABLE kpi.baseline (
  workspace_id uuid     NOT NULL,
  cell_id      integer  NOT NULL,
  slot         smallint NOT NULL,
  window_end   date     NOT NULL,
  days_used    smallint NOT NULL CONSTRAINT baseline_days_used CHECK (days_used BETWEEN 0 AND 28),
  median       real,
  p10          real,
  p90          real,
  mad          real,
  hour_median  real[],
  PRIMARY KEY (workspace_id, cell_id, slot)
)
"""

UPGRADE = [
    GROUP_DAY,
    "CREATE INDEX group_day_day ON kpi.group_day (workspace_id, day)",
    *secure_tenant_table("kpi.group_day"),
    BASELINE,
    *secure_tenant_table("kpi.baseline"),
]
DOWNGRADE = ["DROP TABLE kpi.baseline", "DROP TABLE kpi.group_day"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-5: nightly group rollups with their coverage, and each cell's 28-day normal range per KPI.
