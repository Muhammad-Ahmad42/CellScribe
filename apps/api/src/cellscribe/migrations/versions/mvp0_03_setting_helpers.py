from alembic import op

revision = "mvp0_03"
down_revision = "mvp0_02"
branch_labels = None
depends_on = None

CURRENT_WORKSPACE = """
CREATE FUNCTION core.current_workspace() RETURNS uuid
  LANGUAGE sql STABLE PARALLEL SAFE
  AS $$ SELECT nullif(current_setting('app.workspace_id', true), '')::uuid $$
"""
CURRENT_USER_ID = """
CREATE FUNCTION core.current_user_id() RETURNS uuid
  LANGUAGE sql STABLE PARALLEL SAFE
  AS $$ SELECT nullif(current_setting('app.user_id', true), '')::uuid $$
"""
VECTOR_GUARD = """
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_extension WHERE extname = 'vector') THEN
    RAISE EXCEPTION 'The vector extension is missing: run the database bootstrap first';
  END IF;
END $$
"""
_HELPERS = "core.current_workspace(), core.current_user_id()"

UPGRADE = [
    VECTOR_GUARD,
    CURRENT_WORKSPACE,
    CURRENT_USER_ID,
    f"REVOKE EXECUTE ON FUNCTION {_HELPERS} FROM PUBLIC",
    f"GRANT EXECUTE ON FUNCTION {_HELPERS} TO cs_app, cs_support, cs_definer",
]
DOWNGRADE = ["DROP FUNCTION core.current_user_id()", "DROP FUNCTION core.current_workspace()"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-0: the two setting helpers, NULL when unset, and a check that the bootstrap made the vector extension.
