from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p56_04"
down_revision = "p56_03"
branch_labels = None
depends_on = None

DUE_SCHEDULES = """
CREATE FUNCTION delivery.enqueue_due_schedules(p_limit integer) RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_row record;
  v_made integer := 0;
BEGIN
  FOR v_row IN
    SELECT s.id, s.workspace_id, s.next_due_at FROM delivery.schedule s
     WHERE s.next_due_at <= now() AND s.paused_at IS NULL
     ORDER BY s.next_due_at, s.id LIMIT least(greatest(coalesce(p_limit, 100), 1), 1000)
  LOOP
    PERFORM core.insert_job(v_row.workspace_id, v_row.workspace_id::text, 'schedule_due',
                            jsonb_build_object('schedule_id', v_row.id, 'due_at', v_row.next_due_at),
                            'schedule_due:' || v_row.id || ':' || to_char(v_row.next_due_at AT TIME ZONE
                                'UTC',
                                                                          'YYYYMMDD"T"HH24MISS'), now());
    v_made := v_made + 1;
  END LOOP;
  RETURN v_made;
END $$
"""
MEMBER_ADDRESSES = """
CREATE FUNCTION core.member_addresses()
  RETURNS TABLE (user_id uuid, role text, display_name text, email text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT m.user_id, m.role, u.display_name, u.email
    FROM core.membership m
    JOIN core.app_user u ON u.id = m.user_id
    JOIN core.workspace w ON w.id = m.workspace_id
   WHERE m.workspace_id = core.current_workspace() AND m.ended_at IS NULL
     AND NOT EXISTS (SELECT 1 FROM core.deactivation d WHERE d.organisation_id = w.organisation_id
                      AND d.user_id = m.user_id AND d.reactivated_at IS NULL)
   ORDER BY u.display_name, m.user_id
$$
"""
MEMBER_INVITATION = """
CREATE FUNCTION core.member_invitation_for_send(p_id uuid) RETURNS text
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_found core.invitation%ROWTYPE;
  v_token text := core.new_invitation_token();
BEGIN
  SELECT * INTO v_found FROM core.invitation i
   WHERE i.id = p_id AND i.kind = 'member' AND i.workspace_id = core.current_workspace()
     AND i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > now()
     AND EXISTS (SELECT 1 FROM delivery.outbound o WHERE o.invitation_id = i.id
                  AND o.workspace_id = i.workspace_id AND o.state IN ('queued', 'sending'))
   FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  UPDATE core.invitation SET token_hash = sha256(convert_to(v_token, 'UTF8')) WHERE id = p_id;
  PERFORM core.audit_invitation(p_id, v_found.organisation_id, v_found.workspace_id,
                                'invitation.token_issued', jsonb_build_object('expires_at',
                                    v_found.expires_at));
  RETURN v_token;
END $$
"""
FIRST_ADMIN_INVITATION = """
CREATE FUNCTION core.first_admin_invitation(p_id uuid)
  RETURNS TABLE (address text, organisation_name text, expires_at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT i.email, o.name, i.expires_at
    FROM core.invitation i JOIN core.organisation o ON o.id = i.organisation_id
   WHERE i.id = p_id AND i.kind = 'organisation_admin' AND i.invited_by IS NULL
$$
"""
NOTIFY_CHAIN_BROKEN = """
CREATE FUNCTION core.notify_chain_broken(p_workspace uuid, p_seq bigint) RETURNS bigint
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT core.insert_job(w.id, w.id::text, 'notify',
                         jsonb_build_object('kind', 'audit_chain_broken', 'seq', p_seq),
                         'notify:audit_chain:' || p_seq, now())
    FROM core.workspace w WHERE w.id = p_workspace AND p_seq > 0
$$
"""
FUNCTIONS = {
    "delivery.enqueue_due_schedules(integer)": (DUE_SCHEDULES, ["cs_scheduler"]),
    "core.member_addresses()": (MEMBER_ADDRESSES, ["cs_app"]),
    "core.member_invitation_for_send(uuid)": (MEMBER_INVITATION, ["cs_app"]),
    "core.first_admin_invitation(uuid)": (FIRST_ADMIN_INVITATION, ["cs_scheduler"]),
    "core.notify_chain_broken(uuid, bigint)": (NOTIFY_CHAIN_BROKEN, ["cs_scheduler"]),
}


def upgrade() -> None:
    op.execute("GRANT SELECT ON delivery.schedule, delivery.outbound TO cs_definer")
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    op.execute("REVOKE SELECT ON delivery.schedule FROM cs_definer")


# Batch 5.6: definers for jobs, which have no user: due schedules, addresses, M1 tokens, chain notice.
