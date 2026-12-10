from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import FAULT_FAMILIES, sql_list

revision = "mvp6_04"
down_revision = "mvp6_03"
branch_labels = None
depends_on = None

FAMILIES = sql_list(FAULT_FAMILIES)

CAUSE = f"""
CREATE TABLE analysis.cause (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  issue_id     uuid NOT NULL,
  rank         smallint NOT NULL CONSTRAINT cause_rank CHECK (rank > 0),
  family       text NOT NULL CONSTRAINT cause_family CHECK (family IN ({FAMILIES})),
  code         text NOT NULL CONSTRAINT cause_code CHECK (length(code) > 0),
  probability  real NOT NULL CONSTRAINT cause_probability CHECK (probability BETWEEN 0 AND 1),
  evidence     jsonb NOT NULL DEFAULT '{{}}',
  signature_id uuid,
  CONSTRAINT cause_rank_unique UNIQUE (issue_id, rank),
  CONSTRAINT cause_issue FOREIGN KEY (workspace_id, issue_id) REFERENCES analysis.issue (workspace_id, id),
  CONSTRAINT cause_signature FOREIGN KEY (workspace_id, signature_id)
    REFERENCES analysis.fault_signature (workspace_id, id)
)
"""

UPGRADE = [
    CAUSE,
    "CREATE INDEX cause_issue ON analysis.cause (workspace_id, issue_id)",
    "CREATE INDEX cause_signature ON analysis.cause (workspace_id, signature_id)",
    *secure_tenant_table("analysis.cause"),
]
DOWNGRADE = ["DROP TABLE analysis.cause"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-6: an issue's likely causes with probability and evidence, each naming the fault signature that fired.
