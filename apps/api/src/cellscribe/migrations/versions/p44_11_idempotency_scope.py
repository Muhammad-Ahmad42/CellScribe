from alembic import op

revision = "p44_11"
down_revision = "p44_10"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER TABLE core.idempotency DROP CONSTRAINT idempotency_pkey",
    "ALTER TABLE core.idempotency ADD CONSTRAINT idempotency_scope "
    "UNIQUE NULLS NOT DISTINCT (workspace_id, user_id, key)",
    "ALTER TABLE core.idempotency ADD COLUMN headers jsonb",
]
DOWNGRADE = [
    "TRUNCATE core.idempotency",
    "ALTER TABLE core.idempotency DROP COLUMN headers",
    "ALTER TABLE core.idempotency DROP CONSTRAINT idempotency_scope",
    "ALTER TABLE core.idempotency ADD PRIMARY KEY (workspace_id, key)",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 4.4 part b: a request key is unique per workspace and user, and its stored answer keeps its headers.
