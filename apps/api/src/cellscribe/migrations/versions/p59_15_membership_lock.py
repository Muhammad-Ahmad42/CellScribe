from alembic import op

from cellscribe.core.db.history import earlier_function, earlier_module, edited_function

revision = "p59_15"
down_revision = "p59_14"
branch_labels = None
depends_on = None

STRONG = "FOR UPDATE"
NO_KEY = "FOR NO KEY UPDATE"


def current_membership() -> str:
    module = earlier_module("p58_02")
    return edited_function("p3_18", "APPLY_MEMBERSHIP", module.OUTBOX_OLD, module.OUTBOX_NEW)


def current_zone() -> str:
    return earlier_function("p58_05", "SET_ZONE")


def softened(body: str, name: str) -> str:
    if body.count(STRONG) != 1 or NO_KEY in body:
        raise LookupError(f"{name} does not hold exactly one row lock to soften")
    return body.replace(STRONG, NO_KEY)


def upgrade() -> None:
    op.execute(softened(current_membership(), "apply_membership"))
    op.execute(softened(current_zone(), "set_workspace_zone"))


def downgrade() -> None:
    op.execute(current_zone())
    op.execute(current_membership())


# B167 AD-4: apply_membership and set_workspace_zone lock the workspace row no-key (B105 undone).
