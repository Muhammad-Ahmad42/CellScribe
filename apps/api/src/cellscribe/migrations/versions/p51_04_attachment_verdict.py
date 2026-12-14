from alembic import op

revision = "p51_04"
down_revision = "p51_03"
branch_labels = None
depends_on = None

VERDICTS = "'allowed', 'type_not_allowed', 'too_large', 'infected', 'archive_limits', 'not_checked'"
UPGRADE = [
    f"ALTER TABLE intake.attachment ADD COLUMN verdict text "
    f"CONSTRAINT attachment_verdict CHECK (verdict IN ({VERDICTS}))",
    "ALTER TABLE intake.attachment ADD COLUMN threat_name text "
    "CONSTRAINT attachment_threat_name CHECK (threat_name ~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$')",
    "ALTER TABLE intake.attachment ADD CONSTRAINT attachment_threat_infected "
    "CHECK (threat_name IS NULL OR verdict = 'infected')",
]
DOWNGRADE = [
    "ALTER TABLE intake.attachment DROP CONSTRAINT attachment_threat_infected",
    "ALTER TABLE intake.attachment DROP COLUMN threat_name",
    "ALTER TABLE intake.attachment DROP COLUMN verdict",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.1: each attachment's verdict from the gate's checks and the threat the scanner named.
