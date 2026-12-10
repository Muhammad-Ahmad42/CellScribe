from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import SEVERITIES, sql_list

revision = "mvp6_03"
down_revision = "mvp6_02"
branch_labels = None
depends_on = None

SEVERITY = sql_list(SEVERITIES)

EPISODE = """
CREATE TABLE analysis.episode (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  cell_id      integer NOT NULL,
  slot         smallint NOT NULL,
  started_on   date NOT NULL,
  ended_on     date,
  worst_value  real,
  group_id     uuid,
  CONSTRAINT episode_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT episode_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id),
  CONSTRAINT episode_group FOREIGN KEY (workspace_id, group_id)
    REFERENCES analysis.episode_group (workspace_id, id),
  CONSTRAINT episode_days CHECK (ended_on IS NULL OR ended_on >= started_on)
)
"""
ISSUE = f"""
CREATE TABLE analysis.issue (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  run_id       uuid NOT NULL,
  cell_id      integer NOT NULL,
  slot         smallint NOT NULL,
  day          date NOT NULL,
  value        real,
  baseline     real,
  impact       real NOT NULL,
  rank         integer NOT NULL CONSTRAINT issue_rank CHECK (rank > 0),
  severity     text NOT NULL CONSTRAINT issue_severity CHECK (severity IN ({SEVERITY})),
  episode_id   uuid,
  CONSTRAINT issue_once UNIQUE (run_id, cell_id, slot),
  CONSTRAINT issue_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT issue_run FOREIGN KEY (workspace_id, run_id) REFERENCES analysis.run (workspace_id, id),
  CONSTRAINT issue_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id),
  CONSTRAINT issue_kpi FOREIGN KEY (workspace_id, slot) REFERENCES kpi.definition (workspace_id, slot),
  CONSTRAINT issue_episode FOREIGN KEY (workspace_id, episode_id)
    REFERENCES analysis.episode (workspace_id, id)
)
"""

UPGRADE = [
    EPISODE,
    "CREATE INDEX episode_cell ON analysis.episode (workspace_id, cell_id, slot)",
    "CREATE INDEX episode_by_group ON analysis.episode (workspace_id, group_id)",
    *secure_tenant_table("analysis.episode"),
    ISSUE,
    "CREATE INDEX issue_worklist ON analysis.issue (workspace_id, day, rank)",
    *secure_tenant_table("analysis.issue"),
]
DOWNGRADE = ["DROP TABLE analysis.issue", "DROP TABLE analysis.episode"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-6: cell episodes, which point at their network-wide group, and the ranked issues of each run.
