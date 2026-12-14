from alembic import op

from cellscribe.core.db.audit import drop_row_audit, row_audit
from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function, edited_function

revision = "p59_14"
down_revision = "p59_13"
branch_labels = None
depends_on = None

OLD_CAP = """  IF v_grant.ends_at + make_interval(hours => p_hours) > now() + interval '7 days' THEN
    RAISE EXCEPTION 'support-grant-window' USING ERRCODE = 'CS400';
  END IF;"""
NEW_CAP = """  IF now() + make_interval(hours => p_hours) <= v_grant.ends_at THEN
    RAISE EXCEPTION 'support-grant-shorter' USING ERRCODE = 'CS400';
  END IF;"""
OLD_SET = "SET ends_at = ends_at + make_interval(hours => p_hours)"
NEW_SET = "SET ends_at = now() + make_interval(hours => p_hours)"
IDENTITY_AUDIT = "core.audit_identity_sync(uuid, text, boolean)"
AUDIT_IDENTITY_SYNC = """
CREATE FUNCTION core.audit_identity_sync(p_user uuid, p_outcome text, p_enabled boolean) RETURNS bigint
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF p_user IS NULL OR p_outcome NOT IN ('applied', 'person_gone', 'not_managed', 'account_missing') THEN
    RAISE EXCEPTION 'audit-incomplete' USING ERRCODE = 'CS400';
  END IF;
  RETURN audit.append_platform_event('identity_sync.' || p_outcome, 'user:' || p_user,
                                     jsonb_build_object('enabled', p_enabled));
END $$
"""
BRANDING_AUDIT = "delivery.audit_branding(text, integer)"
AUDIT_BRANDING = """
CREATE FUNCTION delivery.audit_branding(p_action text, p_version integer) RETURNS bigint
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_workspace uuid := core.current_workspace();
BEGIN
  IF v_workspace IS NULL
     OR p_action NOT IN ('branding.updated', 'branding.logo_set', 'branding.logo_removed') THEN
    RAISE EXCEPTION 'audit-incomplete' USING ERRCODE = 'CS400';
  END IF;
  RETURN audit.append_event(v_workspace, p_action, 'delivery.branding:' || v_workspace,
                            jsonb_build_object('version', p_version));
END $$
"""


def extend_body() -> str:
    cap = edited_function("p58_07", "EXTEND", OLD_CAP, NEW_CAP)
    if cap.count(OLD_SET) != 1:
        raise LookupError("the extend function does not hold the end update exactly once")
    return cap.replace(OLD_SET, NEW_SET)


def upgrade() -> None:
    op.execute(extend_body())
    op.execute(AUDIT_IDENTITY_SYNC)
    for statement in hand_to_definer(IDENTITY_AUDIT, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(AUDIT_BRANDING)
    for statement in hand_to_definer(BRANDING_AUDIT, ["cs_app"]):
        op.execute(statement)
    op.execute(drop_row_audit("delivery.branding"))


def downgrade() -> None:
    for statement in row_audit("delivery.branding", ("workspace_id",)):
        op.execute(statement)
    op.execute(f"DROP FUNCTION {BRANDING_AUDIT}")
    op.execute(f"DROP FUNCTION {IDENTITY_AUDIT}")
    op.execute(earlier_function("p58_07", "EXTEND"))


# Extending support access counts from now, and identity sync and branding write named audit events.
