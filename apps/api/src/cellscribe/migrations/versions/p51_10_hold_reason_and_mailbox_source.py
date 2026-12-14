from alembic import op

from cellscribe.core.db.values import HOLD_REASONS, sql_list

revision = "p51_10"
down_revision = "p51_09"
branch_labels = None
depends_on = None

NEW = "scan_unavailable"
OLD_REASONS = tuple(reason for reason in HOLD_REASONS if reason != NEW)
DROP_CHECK = "ALTER TABLE intake.hold DROP CONSTRAINT hold_reasons"
INDEX = (
    "CREATE UNIQUE INDEX source_one_per_mailbox ON intake.source (workspace_id, mailbox_id) "
    "WHERE kind = 'mailbox'"
)


def add_check(reasons: tuple[str, ...]) -> str:
    return (
        "ALTER TABLE intake.hold ADD CONSTRAINT hold_reasons "
        f"CHECK (cardinality(reason_codes) > 0 AND reason_codes <@ ARRAY[{sql_list(reasons)}])"
    )


def add_old_check() -> str:
    return f"""
DO $$
BEGIN
  {add_check(OLD_REASONS)};
EXCEPTION WHEN check_violation THEN
  RAISE EXCEPTION 'cannot roll back p51_10: a hold has the reason {NEW}'
    USING ERRCODE = 'check_violation';
END $$
"""


def upgrade() -> None:
    op.execute(DROP_CHECK)
    op.execute(add_check(HOLD_REASONS))
    op.execute(INDEX)


def downgrade() -> None:
    op.execute("DROP INDEX intake.source_one_per_mailbox")
    op.execute(DROP_CHECK)
    op.execute(add_old_check())


# Batch 5.1: hold reason scan_unavailable, and one mailbox source per mailbox.
