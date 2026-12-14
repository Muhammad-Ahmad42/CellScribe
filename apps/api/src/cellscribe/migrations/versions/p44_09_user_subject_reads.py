from alembic import op

from cellscribe.core.db.history import earlier_function

revision = "p44_09"
down_revision = "p44_08"
branch_labels = None
depends_on = None

USER_ID_FOR_SUBJECT = """
CREATE OR REPLACE FUNCTION core.user_id_for_subject(
    p_issuer text, p_subject text, p_email text, p_email_verified boolean, p_display_name text)
  RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_id uuid;
  v_email text;
  v_verified boolean;
  v_wanted boolean := coalesce(p_email_verified, false);
BEGIN
  IF coalesce(p_issuer, '') = '' OR coalesce(p_subject, '') = '' OR coalesce(p_email, '') = '' THEN
    RAISE EXCEPTION 'subject-incomplete' USING ERRCODE = 'CS400';
  END IF;
  SELECT u.id, u.email, u.email_verified INTO v_id, v_email, v_verified
    FROM core.app_user u WHERE u.issuer = p_issuer AND u.idp_subject = p_subject;
  IF v_id IS NOT NULL AND v_email = p_email AND v_verified = v_wanted THEN
    RETURN v_id;
  END IF;
  BEGIN
    INSERT INTO core.app_user AS u (id, issuer, idp_subject, email, email_verified, display_name)
    VALUES (uuidv7(), p_issuer, p_subject, p_email, v_wanted, coalesce(nullif(p_display_name, ''), p_email))
    ON CONFLICT (issuer, idp_subject) DO UPDATE
      SET email = EXCLUDED.email, email_verified = EXCLUDED.email_verified
      WHERE (u.email, u.email_verified) IS DISTINCT FROM (EXCLUDED.email, EXCLUDED.email_verified)
    RETURNING u.id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'account-conflict' USING ERRCODE = 'CS409';
  END;
  IF v_id IS NULL THEN
    SELECT u.id INTO v_id FROM core.app_user u WHERE u.issuer = p_issuer AND u.idp_subject = p_subject;
  END IF;
  RETURN v_id;
END $$
"""


def upgrade() -> None:
    op.execute(USER_ID_FOR_SUBJECT)


def downgrade() -> None:
    op.execute(earlier_function("p3_21", "USER_ID_FOR_SUBJECT"))


# Batch 4.4 (B114): a sign-in writes the user row only when its email or verified mark changed.
