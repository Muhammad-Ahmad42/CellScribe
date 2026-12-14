from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module

revision = "p51_07"
down_revision = "p51_06"
branch_labels = None
depends_on = None

NAME = "intake.purge_message_text"
TABLE = "intake.mail_message"
DUE = "t.body_removed_at IS NULL AND t.body_masked IS NOT NULL AND t.received_at < now() - interval '90 days'"
CHANGE = "UPDATE intake.mail_message SET body_masked = NULL, body_removed_at = now()"
GRANT = "GRANT SELECT, UPDATE (body_masked, body_removed_at) ON intake.mail_message TO cs_definer"
REVOKE = [
    "REVOKE SELECT, UPDATE (body_masked, body_removed_at) ON intake.mail_message FROM cs_definer",
    "REVOKE SELECT ON intake.mail_message FROM cs_definer",
]


def body() -> str:
    earlier = earlier_module("p44_13")
    template: str = earlier.TEMPLATE
    return template.format(name=NAME, table=TABLE, due=DUE, change=CHANGE, batch=earlier.BATCH)


def upgrade() -> None:
    op.execute(GRANT)
    op.execute(body())
    for statement in hand_to_definer(f"{NAME}()", ["cs_scheduler"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {NAME}()")
    for statement in REVOKE:
        op.execute(statement)


# Batch 5.1: a held email's masked text joins the 90-day purge, skipping workspaces under a retention hold.
