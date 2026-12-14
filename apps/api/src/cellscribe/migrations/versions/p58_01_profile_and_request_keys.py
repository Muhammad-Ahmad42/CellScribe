from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function, edited_function

revision = "p58_01"
down_revision = "p57_04"
branch_labels = None
depends_on = None

PROFILE = "core.update_own_profile(text, integer)"
UPDATE_OWN_PROFILE = """
CREATE FUNCTION core.update_own_profile(p_name text, p_version integer) RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_user uuid := core.current_user_id();
  v_version integer;
BEGIN
  IF v_user IS NULL OR length(btrim(coalesce(p_name, ''))) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'profile-invalid' USING ERRCODE = 'CS400';
  END IF;
  UPDATE core.app_user SET display_name = btrim(p_name), version = version + 1
   WHERE id = v_user AND version = p_version
  RETURNING version INTO v_version;
  IF v_version IS NOT NULL THEN
    PERFORM audit.append_platform_event('user.profile_updated', 'user:' || v_user, '{}'::jsonb);
  END IF;
  RETURN v_version;
END $$
"""
OLD_SET = "SET email = EXCLUDED.email, email_verified = EXCLUDED.email_verified"
UPGRADE = [
    "ALTER TABLE core.idempotency ALTER COLUMN workspace_id DROP NOT NULL, "
    "ADD CONSTRAINT idempotency_owner CHECK (workspace_id IS NOT NULL OR user_id IS NOT NULL)",
    "CREATE POLICY idempotency_person ON core.idempotency TO cs_app "
    "USING (workspace_id IS NULL AND user_id = core.current_user_id()) "
    "WITH CHECK (workspace_id IS NULL AND user_id = core.current_user_id())",
    "ALTER TABLE core.app_user ADD COLUMN version integer NOT NULL DEFAULT 1 "
    "CONSTRAINT app_user_version CHECK (version > 0)",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)
    op.execute(
        edited_function("p44_09", "USER_ID_FOR_SUBJECT", OLD_SET, OLD_SET + ", version = u.version + 1")
    )
    op.execute(UPDATE_OWN_PROFILE)
    for statement in hand_to_definer(PROFILE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {PROFILE}")
    op.execute(earlier_function("p44_09", "USER_ID_FOR_SUBJECT"))
    op.execute("ALTER TABLE core.app_user DROP COLUMN version")
    op.execute("DROP POLICY idempotency_person ON core.idempotency")
    op.execute("TRUNCATE core.idempotency")
    op.execute("ALTER TABLE core.idempotency DROP CONSTRAINT idempotency_owner")
    op.execute("ALTER TABLE core.idempotency ALTER COLUMN workspace_id SET NOT NULL")


# Batch 5.8: request keys outside a workspace, the profile's version and an audited own-profile update.
