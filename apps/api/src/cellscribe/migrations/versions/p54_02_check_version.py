from alembic import op

revision = "p54_02"
down_revision = "p54_01"
branch_labels = None
depends_on = None


UPGRADE = [
    "ALTER TABLE ai.number_check ADD COLUMN version integer",
    "ALTER TABLE ai.number_check ADD CONSTRAINT number_check_version FOREIGN KEY (note_id, version) "
    "REFERENCES ai.note_version (note_id, version)",
]
DOWNGRADE = [
    "ALTER TABLE ai.number_check DROP CONSTRAINT number_check_version",
    "ALTER TABLE ai.number_check DROP COLUMN version",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.4: a number check names the note version it checked, null for a model try not kept.
