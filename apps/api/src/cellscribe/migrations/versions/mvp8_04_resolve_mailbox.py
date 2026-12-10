from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp8_04"
down_revision = "mvp8_03"
branch_labels = None
depends_on = None

SIGNATURE = "intake.resolve_mailbox(text)"
RESOLVE_MAILBOX = """
CREATE FUNCTION intake.resolve_mailbox(p_address text)
  RETURNS TABLE (workspace_id uuid, mailbox_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT m.workspace_id, m.id FROM intake.mailbox m
   WHERE lower(m.address) = lower(btrim(p_address)) AND m.kind = 'routing' AND m.state <> 'disconnected'
$$
"""


def upgrade() -> None:
    op.execute(RESOLVE_MAILBOX)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# MVP-8: the receiving address's workspace and mailbox, for the mail hook once its signature is verified.
