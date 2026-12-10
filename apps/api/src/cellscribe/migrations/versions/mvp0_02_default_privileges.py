from alembic import op

revision = "mvp0_02"
down_revision = "mvp0_01"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER DEFAULT PRIVILEGES FOR ROLE cs_owner REVOKE EXECUTE ON ROUTINES FROM PUBLIC",
    "ALTER DEFAULT PRIVILEGES FOR ROLE cs_definer REVOKE EXECUTE ON ROUTINES FROM PUBLIC",
]
DOWNGRADE = [
    "ALTER DEFAULT PRIVILEGES FOR ROLE cs_definer GRANT EXECUTE ON ROUTINES TO PUBLIC",
    "ALTER DEFAULT PRIVILEGES FOR ROLE cs_owner GRANT EXECUTE ON ROUTINES TO PUBLIC",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-0: no function made by cs_owner or cs_definer is executable by PUBLIC unless granted.
