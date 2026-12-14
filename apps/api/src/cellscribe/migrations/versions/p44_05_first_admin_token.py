from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p44_05"
down_revision = "p44_04"
branch_labels = None
depends_on = None

SIGNATURE = "core.first_admin_token(uuid)"
FIRST_ADMIN_LINK = """
CREATE FUNCTION core.first_admin_token(p_invitation uuid) RETURNS text
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_found core.invitation%ROWTYPE;
  v_token text := core.new_invitation_token();
  v_detail jsonb;
BEGIN
  SELECT * INTO v_found FROM core.invitation i WHERE i.id = p_invitation FOR NO KEY UPDATE;
  IF NOT FOUND OR v_found.kind <> 'organisation_admin' OR v_found.invited_by IS NOT NULL
     OR v_found.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  IF v_found.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation-used' USING ERRCODE = 'CS409';
  END IF;
  IF v_found.expires_at <= now() THEN
    RAISE EXCEPTION 'invitation-expired' USING ERRCODE = 'CS410';
  END IF;
  UPDATE core.invitation SET token_hash = sha256(convert_to(v_token, 'UTF8')) WHERE id = p_invitation;
  v_detail := jsonb_build_object('organisation_id', v_found.organisation_id,
                                 'expires_at', v_found.expires_at);
  PERFORM audit.append_platform_event('invitation.token_issued', 'invitation:' || p_invitation, v_detail);
  PERFORM audit.append_org_event(v_found.organisation_id, 'invitation.token_issued',
                                 'invitation:' || p_invitation, v_detail - 'organisation_id', NULL, NULL);
  RETURN v_token;
END $$
"""


def upgrade() -> None:
    op.execute(FIRST_ADMIN_LINK)
    for statement in hand_to_definer(SIGNATURE, ["cs_scheduler"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# Batch 4.4 (B103): the first organisation admin's token for the platform send; returns the raw token once.
