from alembic import op

revision = "p59_12"
down_revision = "p59_11"
branch_labels = None
depends_on = None

COLUMNS = "eci, nci, arfcn, version"
UPGRADE = [
    """
ALTER TABLE net.cell
  ADD COLUMN eci integer CONSTRAINT cell_eci CHECK (eci BETWEEN 0 AND 268435455),
  ADD COLUMN nci bigint CONSTRAINT cell_nci CHECK (nci BETWEEN 0 AND 68719476735),
  ADD COLUMN arfcn integer CONSTRAINT cell_arfcn CHECK (arfcn BETWEEN 0 AND 3279165),
  ADD COLUMN version integer NOT NULL DEFAULT 1 CONSTRAINT cell_version CHECK (version >= 1)
""",
    "ALTER TABLE net.cell ADD CONSTRAINT cell_pci CHECK (pci BETWEEN 0 AND 1007) NOT VALID",
    f"GRANT INSERT ({COLUMNS}), UPDATE ({COLUMNS}) ON net.cell TO cs_app",
]
DOWNGRADE = [
    "ALTER TABLE net.cell DROP CONSTRAINT cell_pci",
    "ALTER TABLE net.cell DROP COLUMN eci, DROP COLUMN nci, DROP COLUMN arfcn, DROP COLUMN version",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# The cell identities J9 corrects (ECI, NCI, ARFCN) and the version a correction's If-Match checks.
