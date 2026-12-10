from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp1_09"
down_revision = "mvp1_08"
branch_labels = None
depends_on = None

SIGNATURE = "core.provision_organisation(text, text)"

PROVISION_ORGANISATION = """
CREATE FUNCTION core.provision_organisation(p_name text, p_first_admin_email text) RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid := uuidv7();
BEGIN
  IF coalesce(btrim(p_name), '') = '' OR coalesce(p_first_admin_email, '') NOT LIKE '%_@_%' THEN
    RAISE EXCEPTION 'provisioning-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO core.organisation (id, name) VALUES (v_organisation, btrim(p_name));
  INSERT INTO core.invitation (id, kind, organisation_id, email, expires_at)
  VALUES (uuidv7(), 'organisation_admin', v_organisation, btrim(p_first_admin_email),
          now() + interval '7 days');
  RETURN v_organisation;
END $$
"""


def upgrade() -> None:
    op.execute(PROVISION_ORGANISATION)
    for statement in hand_to_definer(SIGNATURE, ["cs_operator"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# MVP-1: the operator's provisioning function: an organisation and its first admin's invitation, 7 days.
