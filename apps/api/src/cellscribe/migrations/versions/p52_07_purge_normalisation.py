from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module

revision = "p52_07"
down_revision = "p52_06"
branch_labels = None
depends_on = None

KEPT_FOR = "(SELECT p.kept_for FROM core.partition_allow_list() p WHERE p.table_name = 'cell_day')"
DELETE = "DELETE FROM {table}"
RULES = {
    "intake.purge_duplicates": ("intake.duplicate", "t.received_at < now() - interval '90 days'"),
    "intake.purge_source_tests": ("intake.source_test", "t.started_at < now() - interval '30 days'"),
    "core.purge_topology_rejects": ("net.topology_reject", "t.created_at < now() - interval '90 days'"),
    "core.purge_load_rows": (
        "kpi.load_row",
        "date_trunc('month', t.day AT TIME ZONE 'UTC') + interval '1 month' "
        f"<= (now() AT TIME ZONE 'UTC') - {KEPT_FOR}",
    ),
}
GRANTS = [
    "GRANT SELECT, DELETE ON intake.duplicate, intake.source_test, net.topology_reject, kpi.load_row "
    "TO cs_definer",
    "GRANT EXECUTE ON FUNCTION core.partition_allow_list() TO cs_definer",
]
UNDO_GRANTS = [
    "REVOKE EXECUTE ON FUNCTION core.partition_allow_list() FROM cs_definer",
    "REVOKE SELECT, DELETE ON intake.duplicate, intake.source_test, net.topology_reject, kpi.load_row "
    "FROM cs_definer",
]


def body(name: str) -> str:
    table, due = RULES[name]
    template = str(earlier_module("p44_13").TEMPLATE)
    return template.format(name=name, table=table, due=due, change=DELETE.format(table=table), batch=10000)


def upgrade() -> None:
    for statement in GRANTS:
        op.execute(statement)
    for name in RULES:
        op.execute(body(name))
        for statement in hand_to_definer(f"{name}()", ["cs_scheduler"]):
            op.execute(statement)


def downgrade() -> None:
    for name in reversed(list(RULES)):
        op.execute(f"DROP FUNCTION {name}()")
    for statement in UNDO_GRANTS:
        op.execute(statement)


# Batch 5.2: purges for duplicates, test results, site-list rejects and load rows, skipping held workspaces.
