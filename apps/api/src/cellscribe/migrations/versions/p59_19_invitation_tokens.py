from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import as_replacement, earlier_function, earlier_module, edited_function

revision = "p59_19"
down_revision = "p59_18"
branch_labels = None
depends_on = None

REISSUE = "core.reissue_invitation_token(uuid)"
FOR_SEND = "core.member_invitation_for_send(uuid)"
CREATE = "core.create_invitation(uuid, uuid, text, text)"
RESEND = "core.resend_invitation(uuid)"
TICKET = "core.invitation_send_ticket(uuid)"
SAVE = "core.sso_save(uuid, integer, boolean, text, text, text, bytea, text[], jsonb)"
TAKEN = "core.sso_domains_taken(uuid, text[])"
QUEUE = (
    "  PERFORM core.insert_job(NULL, 'platform', 'send_org', jsonb_build_object('invitation_id', {id}),\n"
    "                          'send_org:' || {id}{extra}, now());\n"
)
TICKET_BODY = """
CREATE FUNCTION core.invitation_send_ticket(p_invitation uuid)
  RETURNS TABLE (address text, organisation_id uuid, organisation_name text, token text)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_found core.invitation%ROWTYPE;
  v_token text := core.new_invitation_token();
  v_name text;
BEGIN
  SELECT * INTO v_found FROM core.invitation i
   WHERE i.id = p_invitation AND i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > now()
   FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  UPDATE core.invitation SET token_hash = sha256(convert_to(v_token, 'UTF8')) WHERE id = p_invitation;
  PERFORM core.audit_invitation(p_invitation, v_found.organisation_id, v_found.workspace_id,
                                'invitation.token_issued',
                                jsonb_build_object('expires_at', v_found.expires_at));
  SELECT o.name INTO v_name FROM core.organisation o WHERE o.id = v_found.organisation_id;
  RETURN QUERY SELECT v_found.email, v_found.organisation_id, v_name, v_token;
END $$
"""
TAKEN_BODY = """
CREATE FUNCTION core.sso_domains_taken(p_organisation uuid, p_domains text[]) RETURNS text[]
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  RETURN coalesce((SELECT array_agg(DISTINCT lower(d)) FROM core.org_sso s, unnest(s.domains) d
                    WHERE s.organisation_id <> p_organisation
                      AND lower(d) = ANY (SELECT lower(x) FROM unnest(p_domains) x)), '{}');
END $$
"""
GUARD_LINE = "  INSERT INTO core.org_sso (organisation_id) VALUES (p_organisation) ON CONFLICT DO NOTHING;"
DOMAIN_GUARD = (
    "  PERFORM pg_advisory_xact_lock(hashtext('core.org_sso.domains'));\n"
    "  IF cardinality(core.sso_domains_taken(p_organisation, p_domains)) > 0 THEN\n"
    "    RAISE EXCEPTION 'sso-domain-taken' USING ERRCODE = 'CS409';\n  END IF;\n"
)


def _earlier_save() -> str:
    found = earlier_module("p59_13")
    return as_replacement(found.SAVE.replace("@HEAD@", found.HEAD).replace("@GUARD@", found.GUARD))


def _edited(body: str, old: str, new: str) -> str:
    if body.count(old) != 1:
        raise LookupError(old)
    return body.replace(old, new)


def _create() -> str:
    body = as_replacement(earlier_module("p58_04")._create())
    return _edited(body, "  RETURN v_id;", QUEUE.format(id="v_id", extra="") + "  RETURN v_id;")


def _resend() -> str:
    extra = " || ':' || uuidv7()"
    new = QUEUE.format(id="p_invitation", extra=extra) + "  RETURN v_expires;"
    return edited_function("p58_04", "RESEND", "  RETURN v_expires;", new)


def upgrade() -> None:
    for signature in (REISSUE, FOR_SEND):
        op.execute(f"REVOKE ALL ON FUNCTION {signature} FROM cs_app")
        for statement in hand_to_definer(signature, []):
            op.execute(statement)
    for signature, body in ((CREATE, _create()), (RESEND, _resend())):
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    op.execute(TICKET_BODY)
    for statement in hand_to_definer(TICKET, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(TAKEN_BODY)
    for statement in hand_to_definer(TAKEN, ["cs_app"]):
        op.execute(statement)
    op.execute(_edited(_earlier_save(), GUARD_LINE, DOMAIN_GUARD + GUARD_LINE))
    for statement in hand_to_definer(SAVE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(_earlier_save())
    for statement in hand_to_definer(SAVE, ["cs_app"]):
        op.execute(statement)
    for signature in (TAKEN, TICKET):
        op.execute(f"DROP FUNCTION {signature}")
    old = {
        CREATE: as_replacement(earlier_module("p58_04")._create()),
        RESEND: earlier_function("p58_04", "RESEND"),
    }
    for signature, body in old.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    for signature in (REISSUE, FOR_SEND):
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


# B184: raw tokens leave cs_app, creates and resends queue send_org, SSO domains stay unique.
