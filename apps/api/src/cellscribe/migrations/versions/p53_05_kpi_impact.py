from alembic import op

revision = "p53_05"
down_revision = "p53_04"
branch_labels = None
depends_on = None

IMPACT_COLUMNS = """
ALTER TABLE kpi.definition
  ADD COLUMN impact_unit  text CONSTRAINT definition_impact_unit
                          CHECK (impact_unit IN ('failed', 'drops', 'users')),
  ADD COLUMN attempt_noun text NOT NULL DEFAULT 'attempts'
                          CONSTRAINT definition_attempt_noun CHECK (length(attempt_noun) > 0),
  ADD COLUMN user_note    text CONSTRAINT definition_user_note CHECK (length(user_note) > 0),
  ADD COLUMN users_slot   smallint,
  ADD CONSTRAINT definition_users_slot FOREIGN KEY (workspace_id, users_slot)
    REFERENCES kpi.definition (workspace_id, slot)
"""
UPGRADE = [IMPACT_COLUMNS]
DOWNGRADE = [
    "ALTER TABLE kpi.definition DROP COLUMN users_slot, DROP COLUMN user_note, "
    "DROP COLUMN attempt_noun, DROP COLUMN impact_unit"
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.3: how a KPI's impact is counted, its attempt noun, its users note and the slot that counts users.
