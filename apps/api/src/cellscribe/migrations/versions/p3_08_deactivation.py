from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.rls import force_row_security

revision = "p3_08"
down_revision = "p3_07"
branch_labels = None
depends_on = None

DEACTIVATION = """
CREATE TABLE core.deactivation (
  organisation_id  uuid NOT NULL REFERENCES core.organisation (id),
  user_id          uuid NOT NULL REFERENCES core.app_user (id),
  deactivated_at   timestamptz NOT NULL DEFAULT now(),
  deactivated_by   uuid REFERENCES core.app_user (id),
  disabled_account boolean NOT NULL DEFAULT false,
  reactivated_at   timestamptz,
  reactivated_by   uuid REFERENCES core.app_user (id),
  PRIMARY KEY (organisation_id, user_id)
)
"""
ACTIVE_ELSEWHERE = """
CREATE FUNCTION core.active_elsewhere(p_user uuid, p_organisation uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (
       SELECT 1 FROM (SELECT w.organisation_id FROM core.membership m
                        JOIN core.workspace w ON w.id = m.workspace_id
                       WHERE m.user_id = p_user AND m.ended_at IS NULL
                      UNION SELECT a.organisation_id FROM core.org_admin a WHERE a.user_id = p_user) o
        WHERE o.organisation_id <> p_organisation
          AND NOT EXISTS (SELECT 1 FROM core.deactivation d
                           WHERE d.organisation_id = o.organisation_id AND d.user_id = p_user
                             AND d.reactivated_at IS NULL)) $$
"""
SET_DEACTIVATION = """
CREATE FUNCTION core.set_deactivation(p_organisation uuid, p_user uuid, p_active boolean) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_mark core.deactivation%ROWTYPE;
  v_switch boolean;
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF p_active IS NULL OR (NOT p_active AND p_user = core.current_user_id()) THEN
    RAISE EXCEPTION 'deactivation-invalid' USING ERRCODE = 'CS400';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                  WHERE w.organisation_id = p_organisation AND m.user_id = p_user)
     AND NOT EXISTS (SELECT 1 FROM core.org_admin a
                      WHERE a.organisation_id = p_organisation AND a.user_id = p_user) THEN
    RAISE EXCEPTION 'person-not-found' USING ERRCODE = 'CS404';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('deactivation:' || p_user, 0));
  SELECT * INTO v_mark FROM core.deactivation d
   WHERE d.organisation_id = p_organisation AND d.user_id = p_user FOR UPDATE;
  IF (FOUND AND v_mark.reactivated_at IS NULL) <> p_active THEN
    RETURN false;
  END IF;
  IF p_active THEN
    v_switch := v_mark.disabled_account;
    UPDATE core.deactivation SET reactivated_at = now(), reactivated_by = core.current_user_id()
     WHERE organisation_id = p_organisation AND user_id = p_user;
  ELSE
    v_switch := NOT core.active_elsewhere(p_user, p_organisation);
    INSERT INTO core.deactivation AS d (organisation_id, user_id, deactivated_by, disabled_account)
    VALUES (p_organisation, p_user, core.current_user_id(), v_switch)
    ON CONFLICT (organisation_id, user_id) DO UPDATE
      SET deactivated_at = now(), deactivated_by = EXCLUDED.deactivated_by,
          disabled_account = EXCLUDED.disabled_account, reactivated_at = NULL, reactivated_by = NULL;
  END IF;
  IF v_switch THEN
    PERFORM core.insert_job(NULL, 'platform', 'identity_sync',
                            jsonb_build_object('user_id', p_user, 'enabled', p_active), NULL, now());
  END IF;
  PERFORM audit.append_org_event(p_organisation,
            CASE WHEN p_active THEN 'person.reactivated' ELSE 'person.deactivated' END, 'user:' || p_user,
            jsonb_build_object('account_switched', v_switch), NULL, NULL);
  RETURN true;
END $$
"""

UPGRADE = [
    DEACTIVATION,
    *force_row_security("core.deactivation"),
    "CREATE POLICY deactivation_read ON core.deactivation FOR SELECT TO cs_app "
    "USING (core.is_org_admin(organisation_id) OR user_id = core.current_user_id())",
    "GRANT SELECT ON core.deactivation TO cs_app",
    "GRANT SELECT, INSERT, UPDATE ON core.deactivation TO cs_definer",
]
FUNCTIONS = {
    "core.active_elsewhere(uuid, uuid)": (ACTIVE_ELSEWHERE, []),
    "core.set_deactivation(uuid, uuid, boolean)": (SET_DEACTIVATION, ["cs_app"]),
}


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    op.execute("DROP TABLE core.deactivation")


# The deactivation mark per person and organisation, set by its admins, audited, with the account switch job.
