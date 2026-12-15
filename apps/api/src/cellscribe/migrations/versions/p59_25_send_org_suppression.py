from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module

revision = "p59_25"
down_revision = "p59_24"
branch_labels = None
depends_on = None

TICKET = "core.invitation_send_ticket(uuid)"
ATTEMPTS = "delivery.send_org_attempts(bigint)"
ATTEMPTS_BODY = """
CREATE FUNCTION delivery.send_org_attempts(p_job bigint)
  RETURNS TABLE (attempts smallint, max_attempts smallint)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT j.attempts, j.max_attempts FROM core.job j
   WHERE j.id = p_job AND j.kind = 'send_org' AND j.workspace_id IS NULL
$$
"""
RETURNS_OLD = "RETURNS TABLE (address text, organisation_id uuid, organisation_name text, token text)"
RETURNS_NEW = (
    "RETURNS TABLE (address text, organisation_id uuid, organisation_name text, token text, "
    "suppressed boolean)"
)
MINT_OLD = (
    "  UPDATE core.invitation SET token_hash = sha256(convert_to(v_token, 'UTF8')) WHERE id = p_invitation;"
)
GUARD = """  IF EXISTS (SELECT 1 FROM delivery.suppression s
              WHERE s.workspace_id = v_found.workspace_id AND s.address = lower(btrim(v_found.email))) THEN
    PERFORM core.audit_invitation(p_invitation, v_found.organisation_id, v_found.workspace_id,
                                  'invitation.send_suppressed', '{}'::jsonb);
    SELECT o.name INTO v_name FROM core.organisation o WHERE o.id = v_found.organisation_id;
    RETURN QUERY SELECT v_found.email, v_found.organisation_id, v_name, NULL::text, true;
    RETURN;
  END IF;
"""
RETURN_OLD = "  RETURN QUERY SELECT v_found.email, v_found.organisation_id, v_name, v_token;"
RETURN_NEW = "  RETURN QUERY SELECT v_found.email, v_found.organisation_id, v_name, v_token, false;"


def _ticket() -> str:
    body = str(earlier_module("p59_19").TICKET_BODY)
    for old, new in ((RETURNS_OLD, RETURNS_NEW), (MINT_OLD, GUARD), (RETURN_OLD, RETURN_NEW)):
        if body.count(old) != 1:
            raise LookupError(old)
        body = body.replace(old, new if old != MINT_OLD else new + old)
    return body


def upgrade() -> None:
    op.execute("GRANT SELECT (workspace_id, address) ON delivery.suppression TO cs_definer")
    op.execute(f"DROP FUNCTION {TICKET}")
    op.execute(_ticket())
    for statement in hand_to_definer(TICKET, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(ATTEMPTS_BODY)
    for statement in hand_to_definer(ATTEMPTS, ["cs_scheduler"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {ATTEMPTS}")
    op.execute(f"DROP FUNCTION {TICKET}")
    op.execute(earlier_module("p59_19").TICKET_BODY)
    for statement in hand_to_definer(TICKET, ["cs_scheduler"]):
        op.execute(statement)
    op.execute("REVOKE SELECT (workspace_id, address) ON delivery.suppression FROM cs_definer")


# B186: the invitation ticket mints no link for a suppressed address; the send job reads its attempts.
