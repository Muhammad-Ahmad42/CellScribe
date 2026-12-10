from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp3_01"
down_revision = "mvp2_08"
branch_labels = None
depends_on = None

SITE = """
CREATE TABLE net.site (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  code         text NOT NULL CONSTRAINT site_code CHECK (length(code) > 0),
  lat          double precision CONSTRAINT site_lat CHECK (lat BETWEEN -90 AND 90),
  lon          double precision CONSTRAINT site_lon CHECK (lon BETWEEN -180 AND 180),
  CONSTRAINT site_code_unique UNIQUE (workspace_id, code),
  CONSTRAINT site_in_workspace UNIQUE (workspace_id, id)
)
"""
CELL = """
CREATE TABLE net.cell (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  site_id      uuid,
  name         text NOT NULL CONSTRAINT cell_name CHECK (length(name) > 0),
  rat          text NOT NULL CONSTRAINT cell_rat CHECK (rat IN ('NR', 'LTE', 'UMTS', 'GSM')),
  band         text,
  sector       smallint CONSTRAINT cell_sector CHECK (sector >= 0),
  pci          integer,
  azimuth_deg  smallint CONSTRAINT cell_azimuth CHECK (azimuth_deg BETWEEN 0 AND 359),
  first_seen   date NOT NULL,
  last_seen    date NOT NULL,
  CONSTRAINT cell_name_unique UNIQUE (workspace_id, name),
  CONSTRAINT cell_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT cell_site FOREIGN KEY (workspace_id, site_id) REFERENCES net.site (workspace_id, id)
)
"""

UPGRADE = [
    SITE,
    *secure_tenant_table("net.site"),
    CELL,
    "CREATE INDEX cell_site ON net.cell (workspace_id, site_id)",
    *secure_tenant_table("net.cell"),
]
DOWNGRADE = ["DROP TABLE net.cell", "DROP TABLE net.site"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-3: sites in their minimal form and cells with the compact integer key, each tied to one workspace.
