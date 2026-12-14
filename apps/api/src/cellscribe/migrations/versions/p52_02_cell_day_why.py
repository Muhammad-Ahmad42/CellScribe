from alembic import op

from cellscribe.core.db.definer import execute_grants

revision = "p52_02"
down_revision = "p52_01"
branch_labels = None
depends_on = None

SIGNATURE = "kpi.merge_slots(anyarray, anyarray, smallint[])"
MERGE_SLOTS = """
CREATE FUNCTION kpi.merge_slots(p_old anyarray, p_new anyarray, p_slots smallint[]) RETURNS anyarray
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$ SELECT array_agg(CASE WHEN g = ANY (p_slots) THEN p_new[g] ELSE p_old[g] END ORDER BY g)
        FROM generate_series(1, greatest(coalesce(cardinality(p_old), 0),
                                         coalesce(cardinality(p_new), 0))) g $$
"""
UPGRADE = [
    "ALTER TABLE kpi.cell_day ADD COLUMN why smallint[]",
    "ALTER TABLE kpi.cell_day ADD CONSTRAINT cell_day_why "
    "CHECK (why IS NULL OR array_remove(why, NULL) <@ ARRAY[1, 2, 3, 4]::smallint[])",
    MERGE_SLOTS,
    *execute_grants(SIGNATURE, ["cs_app"]),
]
DOWNGRADE = [
    f"DROP FUNCTION {SIGNATURE}",
    "ALTER TABLE kpi.cell_day DROP CONSTRAINT cell_day_why",
    "ALTER TABLE kpi.cell_day DROP COLUMN why",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.2: why a daily value is missing, and the function that merges one load's slots into a row.
