from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module, edited_function

revision = "p58_06"
down_revision = "p58_05"
branch_labels = None
depends_on = None

IDENTITY = "core.identity_target(uuid)"
IDENTITY_TARGET = """
CREATE FUNCTION core.identity_target(p_user uuid)
  RETURNS TABLE (issuer text, subject text, should_be_on boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT u.issuer, u.idp_subject,
         NOT EXISTS (SELECT 1 FROM core.deactivation d
                      WHERE d.user_id = u.id AND d.reactivated_at IS NULL AND d.disabled_account)
    FROM core.app_user u WHERE u.id = p_user
$$
"""
OLD_ENDED = "  v_ended := core.end_org_memberships(p_organisation, p_user);"
NEW_ENDED = """  v_ended := core.end_org_memberships(p_organisation, p_user);
    WITH withdrawn AS (
      UPDATE core.invitation i SET revoked_at = now(), token_hash = NULL
       WHERE i.organisation_id = p_organisation AND i.accepted_at IS NULL AND i.revoked_at IS NULL
         AND lower(i.email) = (SELECT lower(a.email) FROM core.app_user a WHERE a.id = p_user)
      RETURNING i.id, i.organisation_id, i.workspace_id, i.kind)
    SELECT count(*) INTO v_withdrawn FROM (
      SELECT core.audit_invitation(w.id, w.organisation_id, w.workspace_id, 'invitation.withdrawn',
                                   jsonb_build_object('kind', w.kind, 'reason', 'deactivated')) FROM
                                       withdrawn w) q;
    INSERT INTO core.event_outbox (workspace_id, user_id, type, resource_type, resource_id, version)
    SELECT m.workspace_id, core.current_user_id(), 'membership.changed', 'membership', m.id::text, m.version
      FROM core.membership m WHERE m.user_id = p_user AND m.workspace_id = ANY (v_ended);"""
POLICIES = (
    ("insert", "FOR INSERT", "WITH CHECK (user_id = core.current_user_id())"),
    (
        "update",
        "FOR UPDATE",
        "USING (user_id = core.current_user_id()) WITH CHECK (user_id = core.current_user_id())",
    ),
    ("delete", "FOR DELETE", "USING (user_id = core.current_user_id())"),
)


def upgrade() -> None:
    body = edited_function("p3_17", "SET_DEACTIVATION", OLD_ENDED, NEW_ENDED).replace(
        "FOR UPDATE", "FOR NO KEY UPDATE"
    )
    op.execute(
        body.replace("  v_ended uuid[] := '{}';", "  v_ended uuid[] := '{}';\n  v_withdrawn bigint;", 1)
    )
    op.execute(IDENTITY_TARGET)
    for statement in hand_to_definer(IDENTITY, ["cs_scheduler"]):
        op.execute(statement)
    for name, command, clause in POLICIES:
        op.execute(
            f"CREATE POLICY preference_own_{name} ON delivery.notification_preference "
            f"AS RESTRICTIVE {command} TO cs_app {clause}"
        )


def downgrade() -> None:
    for name, _, _ in POLICIES:
        op.execute(f"DROP POLICY preference_own_{name} ON delivery.notification_preference")
    op.execute(f"DROP FUNCTION {IDENTITY}")
    op.execute(earlier_module("p3_25").no_key_version("p3_17", "SET_DEACTIVATION", 3))


# Batch 5.8: deactivation withdraws invitations and announces ended memberships; own preferences only.
