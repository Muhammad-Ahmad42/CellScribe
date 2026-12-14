from alembic import op

revision = "p57_03"
down_revision = "p57_02"
branch_labels = None
depends_on = None

VIEW = """
CREATE VIEW intake.email_view WITH (security_invoker = true) AS
SELECT m.id, m.workspace_id, m.thread_id, t.subject AS thread_subject, t.email_type, m.mailbox_id,
       m.from_addr, m.from_name, m.subject, m.received_at, m.gate, m.gated_at,
       h.id AS hold_id, h.stage AS hold_stage, h.reason_codes AS hold_reasons, h.held_at,
       (SELECT count(*) FROM intake.attachment a
         WHERE a.workspace_id = m.workspace_id AND a.message_id = m.id) AS attachment_count
  FROM intake.mail_message m
  JOIN intake.mail_thread t ON t.workspace_id = m.workspace_id AND t.id = m.thread_id
  LEFT JOIN intake.hold h ON h.workspace_id = m.workspace_id AND h.message_id = m.id
                         AND h.released_at IS NULL AND h.deleted_at IS NULL
"""
UPGRADE = [
    VIEW,
    "GRANT SELECT ON intake.email_view TO cs_app, cs_support",
    "CREATE INDEX mail_message_received ON intake.mail_message (workspace_id, received_at, id)",
]
DOWNGRADE = [
    "DROP INDEX intake.mail_message_received",
    "DROP VIEW intake.email_view",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.7: intake's published email view, read with the caller's rights, with no body, and its paging index.
