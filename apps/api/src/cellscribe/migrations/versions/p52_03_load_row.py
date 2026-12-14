from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p52_03"
down_revision = "p52_02"
branch_labels = None
depends_on = None

LOAD_ROW = """
CREATE TABLE kpi.load_row (
  workspace_id uuid        NOT NULL,
  load_id      uuid        NOT NULL,
  cell_id      integer     NOT NULL,
  day          timestamptz NOT NULL,
  file_row     integer     NOT NULL CONSTRAINT load_row_file_row CHECK (file_row > 0),
  PRIMARY KEY (workspace_id, load_id, cell_id, day),
  CONSTRAINT load_row_load FOREIGN KEY (workspace_id, load_id) REFERENCES intake.load (workspace_id, id),
  CONSTRAINT load_row_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id)
)
"""
UPGRADE = [
    LOAD_ROW,
    "CREATE INDEX load_row_by_cell_day ON kpi.load_row (workspace_id, cell_id, day)",
    "CREATE INDEX load_row_by_day ON kpi.load_row (day)",
    *secure_tenant_table("kpi.load_row", privileges=("SELECT", "INSERT")),
]
DOWNGRADE = ["DROP TABLE kpi.load_row"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.2: the lineage of a fact, which file row of which load gave a cell its value on a day.
