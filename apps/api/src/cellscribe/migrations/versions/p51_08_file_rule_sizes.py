from alembic import op

from cellscribe.core.db.history import earlier_function, edited_function

revision = "p51_08"
down_revision = "p51_07"
branch_labels = None
depends_on = None

ROUND_DOWN = (
    "UPDATE intake.file_rule SET max_bytes = CASE WHEN max_bytes >= 50000000 THEN 50000000 "
    "WHEN max_bytes >= 25000000 THEN 25000000 WHEN max_bytes >= 10000000 THEN 10000000 ELSE 5000000 END "
    "WHERE max_bytes NOT IN (5000000, 10000000, 25000000, 50000000)"
)
DROP_CHECK = "ALTER TABLE intake.file_rule DROP CONSTRAINT file_rule_max_bytes"
ADD_CHECK = "ALTER TABLE intake.file_rule ADD CONSTRAINT file_rule_max_bytes CHECK ({rule})"
CONTRACT_SIZES = "max_bytes IN (5000000, 10000000, 25000000, 50000000)"
OLD_SIZES = "max_bytes BETWEEN 1 AND 52428800"
OLD_WHERE = "WHERE id = p_id AND locked_by"
OWN_WHERE = (
    "WHERE id = p_id AND workspace_id IS NOT DISTINCT FROM core.current_workspace()\n       AND locked_by"
)
UPGRADE = [
    "ALTER TABLE intake.file_rule NO FORCE ROW LEVEL SECURITY",
    ROUND_DOWN,
    "ALTER TABLE intake.file_rule FORCE ROW LEVEL SECURITY",
    DROP_CHECK,
    ADD_CHECK.format(rule=CONTRACT_SIZES),
]
DOWNGRADE = [DROP_CHECK, ADD_CHECK.format(rule=OLD_SIZES)]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)
    op.execute(edited_function("p51_06", "DEFER_JOB", OLD_WHERE, OWN_WHERE))


def downgrade() -> None:
    op.execute(earlier_function("p51_06", "DEFER_JOB"))
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.1: size limits are the contract's decimal sizes (P236); defer_job stays in the caller's workspace.
