from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_10"
down_revision = "p3_09"
branch_labels = None
depends_on = None

INVITATION_PREVIEW = """
CREATE FUNCTION core.invitation_preview(p_token_hash bytea)
  RETURNS TABLE (state text, organisation_name text, workspace_name text, role text, email text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH found AS (
    SELECT i.accepted_at, i.expires_at, i.role AS invited_role, i.email AS invited_email,
           o.name AS organisation, w.name AS workspace
      FROM core.invitation i
      JOIN core.organisation o ON o.id = i.organisation_id
      LEFT JOIN core.workspace w ON w.id = i.workspace_id
     WHERE p_token_hash IS NOT NULL AND i.token_hash = p_token_hash AND i.revoked_at IS NULL)
  SELECT CASE WHEN f.accepted_at IS NOT NULL THEN 'used'
              WHEN f.expires_at <= now() THEN 'expired'
              ELSE 'valid' END,
         f.organisation, f.workspace, f.invited_role, f.invited_email
    FROM found f
  UNION ALL
  SELECT 'invalid', NULL, NULL, NULL, NULL WHERE NOT EXISTS (SELECT 1 FROM found)
$$
"""
INVITER_NAME = """
CREATE FUNCTION core.inviter_name(p_invitation uuid) RETURNS text
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT u.display_name FROM core.invitation i JOIN core.app_user u ON u.id = i.invited_by
       WHERE i.id = p_invitation $$
"""
FUNCTIONS = {
    "core.invitation_preview(bytea)": INVITATION_PREVIEW,
    "core.inviter_name(uuid)": INVITER_NAME,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# The invitation preview by token hash before sign-in, names, role and address only, and the inviter's name.
