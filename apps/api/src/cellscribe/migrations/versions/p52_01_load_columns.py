from alembic import op

revision = "p52_01"
down_revision = "p51_11"
branch_labels = None
depends_on = None

OLD = "'format_not_recognised', 'rows_rejected', 'attempts_exhausted', 'malware_found'"
NEW = f"{OLD}, 'type_not_allowed', 'archive_limits'"

UPGRADE = [
    "ALTER TABLE intake.load ADD COLUMN slots smallint[]",
    "ALTER TABLE intake.load ADD COLUMN failure_code text "
    f"CONSTRAINT load_failure CHECK (failure_code IN ({NEW}))",
    "ALTER TABLE intake.load ADD COLUMN slash_zero integer NOT NULL DEFAULT 0 "
    "CONSTRAINT load_slash_zero CHECK (slash_zero >= 0)",
    "ALTER TABLE intake.load ADD COLUMN nil integer NOT NULL DEFAULT 0 CONSTRAINT load_nil CHECK (nil >= 0)",
    "ALTER TABLE intake.load ADD COLUMN columns_unmapped integer NOT NULL DEFAULT 0 "
    "CONSTRAINT load_columns_unmapped CHECK (columns_unmapped >= 0)",
    "ALTER TABLE intake.file DROP CONSTRAINT file_failure",
    f"ALTER TABLE intake.file ADD CONSTRAINT file_failure CHECK (failure_code IN ({NEW}))",
]
DOWNGRADE = [
    "ALTER TABLE intake.file NO FORCE ROW LEVEL SECURITY",
    "UPDATE intake.file SET failure_code = 'format_not_recognised' "
    "WHERE failure_code IN ('type_not_allowed', 'archive_limits')",
    "ALTER TABLE intake.file FORCE ROW LEVEL SECURITY",
    "ALTER TABLE intake.file DROP CONSTRAINT file_failure",
    f"ALTER TABLE intake.file ADD CONSTRAINT file_failure CHECK (failure_code IN ({OLD}))",
    "ALTER TABLE intake.load DROP COLUMN columns_unmapped",
    "ALTER TABLE intake.load DROP COLUMN nil",
    "ALTER TABLE intake.load DROP COLUMN slash_zero",
    "ALTER TABLE intake.load DROP COLUMN failure_code",
    "ALTER TABLE intake.load DROP COLUMN slots",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.2: a load keeps its slots, failure code and E4's counts; two more failure codes for file and load.
