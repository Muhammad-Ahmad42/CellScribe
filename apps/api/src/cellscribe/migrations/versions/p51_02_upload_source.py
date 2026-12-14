from alembic import op

revision = "p51_02"
down_revision = "p51_01"
branch_labels = None
depends_on = None

UPGRADE = ["CREATE UNIQUE INDEX source_one_upload ON intake.source (workspace_id) WHERE kind = 'upload'"]
DOWNGRADE = ["DROP INDEX intake.source_one_upload"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.1: one upload source per workspace, which every uploaded file names.
