from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function, earlier_module, edited_function

revision = "p56_05"
down_revision = "p56_04"
branch_labels = None
depends_on = None

OLD_RECORD = "delivery.record_org_outbound(uuid, text, text, text, uuid)"
NEW_RECORD = "delivery.record_org_outbound(uuid, text, text, text, uuid, text)"
OLD_MARK = "delivery.mark_org_outbound(uuid, boolean, text, text)"
NEW_MARK = "delivery.mark_org_outbound(uuid, boolean, text, text, boolean)"
CLAIM = "core.claim_job(text[], text)"
RECORD = """
CREATE FUNCTION delivery.record_org_outbound(
    p_organisation uuid, p_template text, p_address text, p_subject text, p_invitation uuid,
    p_occurrence text DEFAULT NULL)
  RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_id uuid := uuidv7();
  v_address text := lower(btrim(p_address));
BEGIN
  IF p_organisation IS NULL OR coalesce(btrim(p_template), '') = '' OR coalesce(v_address, '') = '' THEN
    RAISE EXCEPTION 'outbound-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO delivery.outbound (id, workspace_id, organisation_id, template, address, subject, invitation_id,
                                 occurrence)
  VALUES (v_id, NULL, p_organisation, p_template, v_address, p_subject, p_invitation, p_occurrence)
  ON CONFLICT (organisation_id, workspace_id, template, address, occurrence) WHERE occurrence IS NOT NULL
  DO NOTHING;
  IF NOT FOUND THEN
    RETURN (SELECT o.id FROM delivery.outbound o
             WHERE o.organisation_id = p_organisation AND o.workspace_id IS NULL AND o.template = p_template
               AND o.address = v_address AND o.occurrence = p_occurrence);
  END IF;
  PERFORM audit.append_org_event(p_organisation, 'outbound.queued', 'outbound:' || v_id,
                                 jsonb_build_object('template', p_template, 'invitation_id', p_invitation),
                                 NULL, NULL);
  RETURN v_id;
END $$
"""
MARK = """
CREATE FUNCTION delivery.mark_org_outbound(
    p_id uuid, p_sent boolean, p_provider_message_id text, p_error_code text, p_final boolean DEFAULT true)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid;
  v_code text := CASE WHEN p_error_code ~ '^[a-z][a-z0-9_]{0,63}$' THEN p_error_code ELSE 'failed' END;
  v_end boolean := p_sent OR coalesce(p_final, true);
BEGIN
  IF p_sent IS NULL THEN
    RAISE EXCEPTION 'outbound-incomplete' USING ERRCODE = 'CS400';
  END IF;
  UPDATE delivery.outbound o
     SET state = CASE WHEN p_sent THEN 'sent' WHEN v_end THEN 'failed' ELSE o.state END,
         attempts = o.attempts + 1,
         sent_at = CASE WHEN p_sent THEN now() END,
         failed_at = CASE WHEN v_end AND NOT p_sent THEN now() END,
         last_error = CASE WHEN p_sent THEN NULL ELSE v_code END,
         provider_message_id = CASE WHEN p_sent THEN left(p_provider_message_id, 255) END
   WHERE o.id = p_id AND o.workspace_id IS NULL AND o.state IN ('queued', 'sending')
  RETURNING o.organisation_id INTO v_organisation;
  IF v_organisation IS NULL THEN
    RETURN false;
  END IF;
  IF v_end THEN
    PERFORM audit.append_org_event(
              v_organisation, CASE WHEN p_sent THEN 'outbound.sent' ELSE 'outbound.failed' END,
              'outbound:' || p_id,
              CASE WHEN p_sent THEN '{}'::jsonb ELSE jsonb_build_object('code', v_code) END, NULL, NULL);
  END IF;
  RETURN true;
END $$
"""


def _claim_with_attempts() -> str:
    body = earlier_function("mvp2_03", "CLAIM_JOB")
    body = body.replace(
        "lock_token uuid)", "lock_token uuid,\n                 attempts smallint, max_attempts smallint)", 1
    )
    return body.replace(
        "RETURNING j.id, j.kind, j.payload, j.workspace_id, j.lock_token",
        "RETURNING j.id, j.kind, j.payload, j.workspace_id, j.lock_token, j.attempts, j.max_attempts",
    )


def upgrade() -> None:
    op.execute(edited_function("mvp2_02", "INSERT_JOB", "p_kind = 'send'", "p_kind IN ('send', 'send_org')"))
    op.execute(f"DROP FUNCTION {CLAIM}")
    op.execute(_claim_with_attempts())
    for statement in hand_to_definer(CLAIM, ["cs_app", "cs_scheduler"]):
        op.execute(statement)
    op.execute(f"DROP FUNCTION {OLD_RECORD}")
    op.execute(RECORD)
    for statement in hand_to_definer(NEW_RECORD, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(f"DROP FUNCTION {OLD_MARK}")
    op.execute(MARK)
    for statement in hand_to_definer(NEW_MARK, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(
        edited_function(
            "p3_11",
            "PROVISION_ORGANISATION",
            "  RETURN v_organisation;",
            "  PERFORM core.insert_job(NULL, 'platform', 'send_org',\n"
            "                          jsonb_build_object('invitation_id', v_invitation),\n"
            "                          'send_org:' || v_invitation, now());\n  RETURN v_organisation;",
        )
    )


def downgrade() -> None:
    op.execute(earlier_function("p3_11", "PROVISION_ORGANISATION"))
    op.execute(f"DROP FUNCTION {NEW_MARK}")
    op.execute(earlier_module("p44_04").MARK_ORG_OUTBOUND)
    for statement in hand_to_definer(OLD_MARK, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(f"DROP FUNCTION {NEW_RECORD}")
    op.execute(earlier_module("mvp12_03").RECORD_ORG_OUTBOUND)
    for statement in hand_to_definer(OLD_RECORD, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(f"DROP FUNCTION {CLAIM}")
    op.execute(earlier_module("mvp2_03").CLAIM_JOB)
    for statement in hand_to_definer(CLAIM, ["cs_app", "cs_scheduler"]):
        op.execute(statement)
    op.execute(earlier_function("mvp2_02", "INSERT_JOB"))


# Batch 5.6: send attempts, claim_job counts, occurrence keys, final-only failures, first-admin send_org.
