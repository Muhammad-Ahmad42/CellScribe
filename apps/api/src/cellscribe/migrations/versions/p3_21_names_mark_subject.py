from alembic import op

from cellscribe.core.db.history import earlier_function

revision = "p3_21"
down_revision = "p3_20"
branch_labels = None
depends_on = None

AUDIT_ACTOR_NAMES = """
CREATE OR REPLACE FUNCTION core.audit_actor_names(p_user_ids uuid[])
  RETURNS TABLE (user_id uuid, display_name text, is_support boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT u.id, u.display_name, u.is_support FROM core.app_user u
       WHERE u.id = ANY (p_user_ids) AND core.is_member(core.current_workspace())
         AND EXISTS (SELECT 1 FROM audit.event e
                      WHERE e.workspace_id = core.current_workspace() AND e.actor = u.id::text)
         AND (EXISTS (SELECT 1 FROM core.membership m
                       WHERE m.workspace_id = core.current_workspace() AND m.user_id = u.id)
              OR EXISTS (SELECT 1 FROM core.support_grant g
                          WHERE g.workspace_id = core.current_workspace() AND g.grantee_id = u.id)
              OR EXISTS (SELECT 1 FROM core.org_admin a
                           JOIN core.workspace w ON w.organisation_id = a.organisation_id
                          WHERE w.id = core.current_workspace() AND a.user_id = u.id)) $$
"""
SET_SUPPORT_USER = """
CREATE OR REPLACE FUNCTION core.set_support_user(p_user uuid, p_is_support boolean) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_changed boolean;
BEGIN
  UPDATE core.app_user SET is_support = p_is_support
   WHERE id = p_user AND is_support IS DISTINCT FROM p_is_support;
  v_changed := FOUND;
  IF v_changed THEN
    PERFORM audit.append_platform_event(
              CASE WHEN p_is_support THEN 'support.marked' ELSE 'support.unmarked' END,
              'user:' || p_user, '{}');
  END IF;
  RETURN v_changed;
END $$
"""
USER_ID_FOR_SUBJECT = """
CREATE OR REPLACE FUNCTION core.user_id_for_subject(
    p_issuer text, p_subject text, p_email text, p_email_verified boolean, p_display_name text)
  RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF coalesce(p_issuer, '') = '' OR coalesce(p_subject, '') = '' OR coalesce(p_email, '') = '' THEN
    RAISE EXCEPTION 'subject-incomplete' USING ERRCODE = 'CS400';
  END IF;
  BEGIN
    INSERT INTO core.app_user AS u (id, issuer, idp_subject, email, email_verified, display_name)
    VALUES (uuidv7(), p_issuer, p_subject, p_email, coalesce(p_email_verified, false),
            coalesce(nullif(p_display_name, ''), p_email))
    ON CONFLICT (issuer, idp_subject) DO UPDATE
      SET email = EXCLUDED.email, email_verified = EXCLUDED.email_verified
    RETURNING u.id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'account-conflict' USING ERRCODE = 'CS409';
  END;
  RETURN v_id;
END $$
"""
REPLACED = {
    "AUDIT_ACTOR_NAMES": ("p3_07", AUDIT_ACTOR_NAMES),
    "SET_SUPPORT_USER": ("mvp1_05", SET_SUPPORT_USER),
    "USER_ID_FOR_SUBJECT": ("mvp1_08", USER_ID_FOR_SUBJECT),
}


def upgrade() -> None:
    for _, body in REPLACED.values():
        op.execute(body)


def downgrade() -> None:
    for constant, (earlier, _) in REPLACED.items():
        op.execute(earlier_function(earlier, constant))


# Actor names only for people of this workspace or organisation; the support mark is audited; no email oracle.
