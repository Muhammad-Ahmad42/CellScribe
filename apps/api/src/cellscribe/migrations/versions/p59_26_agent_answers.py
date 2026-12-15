from alembic import op

revision = "p59_26"
down_revision = "p59_25"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE agent.agent_run ADD COLUMN question_message_id text")


def downgrade() -> None:
    op.execute("ALTER TABLE agent.agent_run DROP COLUMN question_message_id")


# M7 answers: the Message-ID of the question sent for a run, so an answer in the thread can be matched.
