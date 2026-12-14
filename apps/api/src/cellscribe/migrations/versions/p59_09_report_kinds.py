from alembic import op

from cellscribe.core.db.values import REPORT_KINDS, sql_list

revision = "p59_09"
down_revision = "p59_08"
branch_labels = None
depends_on = None

V1_KINDS = (*REPORT_KINDS, "compliance_pack", "verification")
UPGRADE = [
    "ALTER TABLE delivery.report DROP CONSTRAINT report_kind",
    f"ALTER TABLE delivery.report ADD CONSTRAINT report_kind CHECK (kind IN ({sql_list(V1_KINDS)}))",
]
DOWNGRADE = [
    "ALTER TABLE delivery.report DROP CONSTRAINT report_kind",
    f"ALTER TABLE delivery.report ADD CONSTRAINT report_kind CHECK (kind IN ({sql_list(REPORT_KINDS)}))",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 reports: the compliance pack and the verification report join the report kinds.
