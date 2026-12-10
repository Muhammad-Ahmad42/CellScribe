from alembic import op

from cellscribe.core.db.history import earlier_function, edited_function

revision = "p3_26"
down_revision = "p3_25"
branch_labels = None
depends_on = None

OLD = "BEGIN\n  UPDATE core.app_user SET is_support"
NEW = (
    "BEGIN\n  IF NOT EXISTS (SELECT 1 FROM core.app_user u WHERE u.id = p_user) THEN\n"
    "    RAISE EXCEPTION 'user-not-found' USING ERRCODE = 'CS404';\n  END IF;\n"
    "  UPDATE core.app_user SET is_support"
)


def upgrade() -> None:
    op.execute(edited_function("p3_21", "SET_SUPPORT_USER", OLD, NEW))


def downgrade() -> None:
    op.execute(earlier_function("p3_21", "SET_SUPPORT_USER"))


# B107: marking or unmarking an unknown person as support raises CS404 instead of returning false.
