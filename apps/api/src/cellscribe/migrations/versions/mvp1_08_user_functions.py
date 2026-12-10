from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp1_08"
down_revision = "mvp1_07"
branch_labels = None
depends_on = None

USER_ID_FOR_SUBJECT = """
CREATE FUNCTION core.user_id_for_subject(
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
  INSERT INTO core.app_user AS u (id, issuer, idp_subject, email, email_verified, display_name)
  VALUES (uuidv7(), p_issuer, p_subject, p_email, coalesce(p_email_verified, false),
          coalesce(nullif(p_display_name, ''), p_email))
  ON CONFLICT (issuer, idp_subject) DO UPDATE
    SET email = EXCLUDED.email, email_verified = EXCLUDED.email_verified
  RETURNING u.id INTO v_id;
  RETURN v_id;
END $$
"""
MEMBER_NAMES = """
CREATE FUNCTION core.member_names() RETURNS TABLE (user_id uuid, display_name text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT m.user_id, u.display_name
        FROM core.membership m JOIN core.app_user u ON u.id = m.user_id
       WHERE m.workspace_id = core.current_workspace() $$
"""
FUNCTIONS = {
    "core.user_id_for_subject(text, text, text, boolean, text)": USER_ID_FOR_SUBJECT,
    "core.member_names()": MEMBER_NAMES,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# MVP-1: maps a verified token to a user, creating it at first sign-in; names of the workspace's members.
