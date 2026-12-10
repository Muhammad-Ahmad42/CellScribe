from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp2_06"
down_revision = "mvp2_05"
branch_labels = None
depends_on = None

FEATURE_FLAG = """
CREATE TABLE core.feature_flag (
  id              uuid PRIMARY KEY,
  scope           text NOT NULL CONSTRAINT feature_flag_scope CHECK (scope IN ('organisation', 'workspace')),
  organisation_id uuid REFERENCES core.organisation (id),
  workspace_id    uuid REFERENCES core.workspace (id),
  name            text NOT NULL CONSTRAINT feature_flag_name CHECK (length(name) > 0),
  enabled         boolean NOT NULL,
  set_by          uuid REFERENCES core.app_user (id),
  set_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT feature_flag_one_scope CHECK (
    (scope = 'organisation' AND organisation_id IS NOT NULL AND workspace_id IS NULL)
    OR (scope = 'workspace' AND workspace_id IS NOT NULL AND organisation_id IS NULL)),
  CONSTRAINT feature_flag_organisation_name UNIQUE (organisation_id, name),
  CONSTRAINT feature_flag_workspace_name UNIQUE (workspace_id, name)
)
"""
ME_FLAGS = """
CREATE FUNCTION core.me_flags()
  RETURNS TABLE (organisation_id uuid, workspace_id uuid, name text, enabled boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH mine AS (
    SELECT m.workspace_id, w.organisation_id
      FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
     WHERE m.user_id = core.current_user_id() AND m.ended_at IS NULL),
  organisations AS (
    SELECT mine.organisation_id FROM mine
    UNION
    SELECT a.organisation_id FROM core.org_admin a WHERE a.user_id = core.current_user_id())
  SELECT f.organisation_id, f.workspace_id, f.name, f.enabled
    FROM core.feature_flag f
   WHERE f.workspace_id IN (SELECT mine.workspace_id FROM mine)
      OR f.organisation_id IN (SELECT o.organisation_id FROM organisations o)
   ORDER BY f.organisation_id, f.workspace_id, f.name
$$
"""

UPGRADE = [
    FEATURE_FLAG,
    *secure_tenant_table("core.feature_flag", privileges=("SELECT",)),
    "GRANT SELECT ON core.feature_flag TO cs_definer",
    ME_FLAGS,
    *hand_to_definer("core.me_flags()", ["cs_app"]),
]
DOWNGRADE = ["DROP FUNCTION core.me_flags()", "DROP TABLE core.feature_flag"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-2: release flags scoped to an organisation or a workspace, and the caller's own flags for /v1/me.
