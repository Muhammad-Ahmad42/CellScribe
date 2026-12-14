from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p44_04"
down_revision = "p44_03"
branch_labels = None
depends_on = None

SIGNATURE = "delivery.mark_org_outbound(uuid, boolean, text, text)"
COLUMNS = "state, attempts, sent_at, failed_at, last_error, provider_message_id"
MARK_ORG_OUTBOUND = """
CREATE FUNCTION delivery.mark_org_outbound(
    p_id uuid, p_sent boolean, p_provider_message_id text, p_error_code text)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid;
  v_code text := CASE WHEN p_error_code ~ '^[a-z][a-z0-9_]{0,63}$' THEN p_error_code ELSE 'failed' END;
BEGIN
  IF p_sent IS NULL THEN
    RAISE EXCEPTION 'outbound-incomplete' USING ERRCODE = 'CS400';
  END IF;
  UPDATE delivery.outbound o
     SET state = CASE WHEN p_sent THEN 'sent' ELSE 'failed' END, attempts = o.attempts + 1,
         sent_at = CASE WHEN p_sent THEN now() END, failed_at = CASE WHEN p_sent THEN NULL ELSE now() END,
         last_error = CASE WHEN p_sent THEN NULL ELSE v_code END,
         provider_message_id = CASE WHEN p_sent THEN left(p_provider_message_id, 255) END
   WHERE o.id = p_id AND o.workspace_id IS NULL AND o.state IN ('queued', 'sending')
  RETURNING o.organisation_id INTO v_organisation;
  IF v_organisation IS NULL THEN
    RETURN false;
  END IF;
  PERFORM audit.append_org_event(
            v_organisation, CASE WHEN p_sent THEN 'outbound.sent' ELSE 'outbound.failed' END,
            'outbound:' || p_id,
            CASE WHEN p_sent THEN '{}'::jsonb ELSE jsonb_build_object('code', v_code) END, NULL, NULL);
  RETURN true;
END $$
"""


def upgrade() -> None:
    op.execute(f"GRANT SELECT, UPDATE ({COLUMNS}) ON delivery.outbound TO cs_definer")
    op.execute(MARK_ORG_OUTBOUND)
    for statement in hand_to_definer(SIGNATURE, ["cs_scheduler"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")
    op.execute(f"REVOKE SELECT, UPDATE ({COLUMNS}) ON delivery.outbound FROM cs_definer")
    op.execute("REVOKE SELECT ON delivery.outbound FROM cs_definer")


# Batch 4.4 (B99): an organisation's email marked sent or failed by the platform send, on its own chain.
