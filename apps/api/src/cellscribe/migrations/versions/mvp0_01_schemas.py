from alembic import op

revision = "mvp0_01"
down_revision = None
branch_labels = None
depends_on = None

SCHEMAS = (
    "core",
    "audit",
    "intake",
    "net",
    "kpi",
    "analysis",
    "ai",
    "workflow",
    "delivery",
    "field",
    "commercial",
    "agent",
)
DEFINER_SCHEMAS = ("core", "audit", "intake", "delivery", "field", "commercial")
_ALL = ", ".join(SCHEMAS)

ROLE_GUARD = """
DO $$
BEGIN
  IF (SELECT count(*) FROM pg_catalog.pg_roles WHERE rolname IN
      ('cs_owner', 'cs_definer', 'cs_app', 'cs_support', 'cs_scheduler', 'cs_operator')) <> 6 THEN
    RAISE EXCEPTION 'The six CellScribe roles are missing: run the database bootstrap first';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles
             WHERE rolname IN ('cs_owner', 'cs_app', 'cs_support', 'cs_scheduler', 'cs_operator')
               AND (rolsuper OR rolbypassrls)) THEN
    RAISE EXCEPTION 'Only cs_definer may bypass row-level security';
  END IF;
  IF NOT (SELECT rolbypassrls FROM pg_catalog.pg_roles WHERE rolname = 'cs_definer') THEN
    RAISE EXCEPTION 'cs_definer must bypass row-level security';
  END IF;
END $$
"""

UPGRADE = [
    ROLE_GUARD,
    *(f"CREATE SCHEMA {name} AUTHORIZATION cs_owner" for name in SCHEMAS),
    f"REVOKE ALL ON SCHEMA {_ALL} FROM PUBLIC",
    f"GRANT USAGE ON SCHEMA {_ALL} TO cs_app, cs_support, cs_definer",
    "GRANT USAGE ON SCHEMA core TO cs_scheduler, cs_operator",
    f"GRANT CREATE ON SCHEMA {', '.join(DEFINER_SCHEMAS)} TO cs_definer",
]
DOWNGRADE = [f"DROP SCHEMA {name}" for name in reversed(SCHEMAS)]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-0: checks the bootstrap's roles, creates the twelve schemas and their USAGE and CREATE grants.
