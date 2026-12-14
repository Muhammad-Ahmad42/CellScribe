from alembic import op

from cellscribe.core.db.values import FAULT_FAMILIES, sql_list

revision = "p53_04"
down_revision = "p53_03"
branch_labels = None
depends_on = None

FAMILIES = sql_list(FAULT_FAMILIES)
GROUP_COLUMNS = f"""
ALTER TABLE analysis.episode_group
  ADD COLUMN site_count     integer NOT NULL DEFAULT 1
                            CONSTRAINT episode_group_site_count CHECK (site_count > 0),
  ADD COLUMN kpi_slots      smallint[] NOT NULL DEFAULT '{{}}',
  ADD COLUMN family         text CONSTRAINT episode_group_family CHECK (family IN ({FAMILIES})),
  ADD COLUMN confidence_pct smallint
                            CONSTRAINT episode_group_confidence CHECK (confidence_pct BETWEEN 0 AND 100)
"""
UPGRADE = [GROUP_COLUMNS]
DOWNGRADE = [
    "ALTER TABLE analysis.episode_group DROP COLUMN confidence_pct, DROP COLUMN family, "
    "DROP COLUMN kpi_slots, DROP COLUMN site_count"
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.3: a group's site count, its KPI slots, its family and how sure the shared cause is.
