from alembic import op

revision = "p51_03"
down_revision = "p51_02"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER TABLE intake.mail_message ADD COLUMN subject text "
    "CONSTRAINT mail_message_subject CHECK (length(subject) <= 998)",
    "ALTER TABLE intake.mail_message ADD COLUMN from_name text "
    "CONSTRAINT mail_message_from_name CHECK (length(from_name) <= 256)",
    "ALTER TABLE intake.mail_message ADD COLUMN envelope_to text "
    "CONSTRAINT mail_message_envelope_to CHECK (length(envelope_to) BETWEEN 3 AND 254)",
    "ALTER TABLE intake.mail_message ADD COLUMN body_masked text "
    "CONSTRAINT mail_message_body_masked CHECK (length(body_masked) <= 20000)",
    "ALTER TABLE intake.mail_message ADD COLUMN body_removed_at timestamptz",
]
DOWNGRADE = [
    "ALTER TABLE intake.mail_message DROP COLUMN body_removed_at",
    "ALTER TABLE intake.mail_message DROP COLUMN body_masked",
    "ALTER TABLE intake.mail_message DROP COLUMN envelope_to",
    "ALTER TABLE intake.mail_message DROP COLUMN from_name",
    "ALTER TABLE intake.mail_message DROP COLUMN subject",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.1: a message's subject, sender name, envelope recipient and masked text, with when the text went.
