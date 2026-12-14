from alembic import op

revision = "p56_03"
down_revision = "p56_02"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER TABLE delivery.alert_rule ADD CONSTRAINT alert_rule_once "
    "UNIQUE (workspace_id, group_id, slot, operator)",
    "ALTER TABLE delivery.notification ADD COLUMN dedupe_key text "
    "CONSTRAINT notification_dedupe_key CHECK (length(dedupe_key) BETWEEN 1 AND 200)",
    "CREATE UNIQUE INDEX notification_once ON delivery.notification (user_id, dedupe_key) "
    "WHERE dedupe_key IS NOT NULL",
]
DOWNGRADE = [
    "DROP INDEX delivery.notification_once",
    "ALTER TABLE delivery.notification DROP COLUMN dedupe_key",
    "ALTER TABLE delivery.alert_rule DROP CONSTRAINT alert_rule_once",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.6: one alert rule per group, slot and operator; a retried notify adds no duplicate item.
