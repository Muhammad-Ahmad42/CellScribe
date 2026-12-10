from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp12_03"
down_revision = "mvp12_02"
branch_labels = None
depends_on = None

SIGNATURE = "delivery.record_org_outbound(uuid, text, text, text, uuid)"
RECORD_ORG_OUTBOUND = """
CREATE FUNCTION delivery.record_org_outbound(
    p_organisation uuid, p_template text, p_address text, p_subject text, p_invitation uuid)
  RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_id uuid := uuidv7();
BEGIN
  IF p_organisation IS NULL OR coalesce(btrim(p_template), '') = ''
     OR coalesce(btrim(p_address), '') = '' THEN
    RAISE EXCEPTION 'outbound-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO delivery.outbound (id, workspace_id, organisation_id, template, address, subject, invitation_id)
  VALUES (v_id, NULL, p_organisation, p_template, lower(btrim(p_address)), p_subject, p_invitation);
  RETURN v_id;
END $$
"""


def upgrade() -> None:
    op.execute("GRANT USAGE ON SCHEMA delivery TO cs_scheduler")
    op.execute(RECORD_ORG_OUTBOUND)
    for statement in hand_to_definer(SIGNATURE, ["cs_scheduler"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")
    op.execute("REVOKE USAGE ON SCHEMA delivery FROM cs_scheduler")


# MVP-12: a platform function that records an organisation's email with no workspace, for its admins to see.
