from alembic import op

revision = "p56_01"
down_revision = "p55_05"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER TABLE delivery.report "
    "ADD COLUMN formats text[] NOT NULL DEFAULT ARRAY['xlsx', 'pdf'] "
    "CONSTRAINT report_formats CHECK (cardinality(formats) > 0 AND formats <@ ARRAY['xlsx', 'pdf']), "
    "ADD COLUMN pdf_theme text NOT NULL DEFAULT 'light' "
    "CONSTRAINT report_pdf_theme CHECK (pdf_theme IN ('light', 'dark')), "
    "ADD COLUMN content_hash text CONSTRAINT report_content_hash CHECK (content_hash ~ '^[0-9a-f]{64}$')",
    "ALTER TABLE delivery.report DROP COLUMN xlsx_key, DROP COLUMN pdf_key",
]
DOWNGRADE = [
    "ALTER TABLE delivery.report ADD COLUMN xlsx_key text, ADD COLUMN pdf_key text",
    "ALTER TABLE delivery.report DROP COLUMN content_hash, DROP COLUMN pdf_theme, DROP COLUMN formats",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.6: the report's formats, PDF look and manifest hash (R12); the unused storage keys are dropped.
