from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.rls import force_row_security

revision = "p59_13"
down_revision = "p59_12"
branch_labels = None
depends_on = None

HEAD = "SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp"
GUARD = """
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;"""
TABLE = """
CREATE TABLE core.org_sso (
  organisation_id  uuid PRIMARY KEY REFERENCES core.organisation (id),
  enabled          boolean NOT NULL DEFAULT false,
  protocol         text NOT NULL DEFAULT 'oidc'
                        CONSTRAINT org_sso_protocol CHECK (protocol IN ('oidc', 'saml')),
  provider_url     text,
  client_id        text,
  secret_enc       bytea,
  domains          text[] NOT NULL DEFAULT '{}',
  mappings         jsonb NOT NULL DEFAULT '[]',
  test_result      text CONSTRAINT org_sso_test_result CHECK (test_result IN ('passed', 'failed')),
  tested_at        timestamptz,
  test_reason      text,
  test_group_count integer,
  test_fingerprint text[],
  version          integer NOT NULL DEFAULT 1 CONSTRAINT org_sso_version CHECK (version >= 1),
  updated_at       timestamptz NOT NULL DEFAULT now()
)
"""
READ = """
CREATE FUNCTION core.sso_read(p_organisation uuid)
  RETURNS SETOF core.org_sso LANGUAGE plpgsql STABLE @HEAD@
AS $$
BEGIN@GUARD@
  RETURN QUERY SELECT * FROM core.org_sso WHERE organisation_id = p_organisation;
END $$
"""
SAVE = """
CREATE FUNCTION core.sso_save(p_organisation uuid, p_expected integer, p_enabled boolean, p_protocol text,
    p_provider_url text, p_client_id text, p_secret bytea, p_domains text[], p_mappings jsonb)
  RETURNS integer LANGUAGE plpgsql @HEAD@
AS $$
DECLARE
  v_version integer;
BEGIN@GUARD@
  INSERT INTO core.org_sso (organisation_id) VALUES (p_organisation) ON CONFLICT DO NOTHING;
  UPDATE core.org_sso SET enabled = p_enabled, protocol = p_protocol, provider_url = p_provider_url,
         client_id = p_client_id, secret_enc = p_secret, domains = p_domains, mappings = p_mappings,
         version = version + 1, updated_at = now()
   WHERE organisation_id = p_organisation AND version = p_expected
  RETURNING version INTO v_version;
  RETURN v_version;
END $$
"""
NOTE = """
CREATE FUNCTION core.sso_note_test(p_organisation uuid, p_result text, p_at timestamptz, p_reason text,
    p_groups integer, p_fingerprint text[])
  RETURNS void LANGUAGE plpgsql @HEAD@
AS $$
BEGIN@GUARD@
  INSERT INTO core.org_sso (organisation_id, test_result, tested_at, test_reason, test_group_count,
                            test_fingerprint)
  VALUES (p_organisation, p_result, p_at, p_reason, p_groups, p_fingerprint)
  ON CONFLICT (organisation_id) DO UPDATE SET test_result = EXCLUDED.test_result,
    tested_at = EXCLUDED.tested_at, test_reason = EXCLUDED.test_reason,
    test_group_count = EXCLUDED.test_group_count, test_fingerprint = EXCLUDED.test_fingerprint;
END $$
"""
FUNCTIONS = {
    "core.sso_read(uuid)": READ,
    "core.sso_save(uuid, integer, boolean, text, text, text, bytea, text[], jsonb)": SAVE,
    "core.sso_note_test(uuid, text, timestamptz, text, integer, text[])": NOTE,
}


def upgrade() -> None:
    op.execute(TABLE)
    for statement in force_row_security("core.org_sso"):
        op.execute(statement)
    op.execute("GRANT SELECT, INSERT, UPDATE ON core.org_sso TO cs_definer")
    for signature, body in FUNCTIONS.items():
        op.execute(body.replace("@HEAD@", HEAD).replace("@GUARD@", GUARD))
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    op.execute("DROP TABLE core.org_sso")


# J5's company sign-in kept per organisation: forced row security, ciphertext secret, closed readers.
