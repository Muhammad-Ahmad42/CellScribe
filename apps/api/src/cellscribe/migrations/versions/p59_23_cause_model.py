from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_23"
down_revision = "p59_22"
branch_labels = None
depends_on = None

TABLE = """
CREATE TABLE analysis.cause_model (
  workspace_id uuid PRIMARY KEY,
  model        jsonb NOT NULL,
  labels       integer NOT NULL CONSTRAINT cause_model_labels CHECK (labels >= 0),
  through      timestamptz,
  trained_at   timestamptz NOT NULL DEFAULT now()
)
"""


def upgrade() -> None:
    op.execute(TABLE)
    for statement in secure_tenant_table("analysis.cause_model"):
        op.execute(statement)


def downgrade() -> None:
    op.execute("DROP TABLE analysis.cause_model")


# B162: the Naive Bayes cause model, one row per workspace, trained from engineers' accepts and rejects.
