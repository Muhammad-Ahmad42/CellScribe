from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp1_05"
down_revision = "mvp1_04"
branch_labels = None
depends_on = None

REFUSE_SUPPORT_ACCESS = """
CREATE FUNCTION core.refuse_support_access() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_support boolean;
BEGIN
  IF TG_TABLE_NAME = 'membership' THEN
    IF NEW.ended_at IS NOT NULL THEN
      RETURN NEW;
    END IF;
  END IF;
  SELECT u.is_support INTO v_support FROM core.app_user u WHERE u.id = NEW.user_id FOR SHARE;
  IF coalesce(v_support, false) THEN
    RAISE EXCEPTION 'support-user-membership' USING ERRCODE = 'CS409';
  END IF;
  RETURN NEW;
END $$
"""
REFUSE_MEMBER_MARK = """
CREATE FUNCTION core.refuse_member_support_mark() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM core.membership m WHERE m.user_id = NEW.id AND m.ended_at IS NULL)
     OR EXISTS (SELECT 1 FROM core.org_admin a WHERE a.user_id = NEW.id) THEN
    RAISE EXCEPTION 'support-user-membership' USING ERRCODE = 'CS409';
  END IF;
  RETURN NEW;
END $$
"""
SET_SUPPORT_USER = """
CREATE FUNCTION core.set_support_user(p_user uuid, p_is_support boolean) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  UPDATE core.app_user SET is_support = p_is_support WHERE id = p_user;
  RETURN FOUND;
END $$
"""
TRIGGERS = [
    "CREATE TRIGGER membership_not_support BEFORE INSERT OR UPDATE ON core.membership "
    "FOR EACH ROW EXECUTE FUNCTION core.refuse_support_access()",
    "CREATE TRIGGER org_admin_not_support BEFORE INSERT OR UPDATE ON core.org_admin "
    "FOR EACH ROW EXECUTE FUNCTION core.refuse_support_access()",
    "CREATE TRIGGER support_mark_without_access BEFORE INSERT OR UPDATE OF is_support ON core.app_user "
    "FOR EACH ROW WHEN (NEW.is_support) EXECUTE FUNCTION core.refuse_member_support_mark()",
]
DOWNGRADE = [
    "DROP FUNCTION core.set_support_user(uuid, boolean)",
    "DROP TRIGGER support_mark_without_access ON core.app_user",
    "DROP TRIGGER org_admin_not_support ON core.org_admin",
    "DROP TRIGGER membership_not_support ON core.membership",
    "DROP FUNCTION core.refuse_member_support_mark()",
    "DROP FUNCTION core.refuse_support_access()",
]


def upgrade() -> None:
    op.execute(REFUSE_SUPPORT_ACCESS)
    op.execute(REFUSE_MEMBER_MARK)
    for signature in ("core.refuse_support_access()", "core.refuse_member_support_mark()"):
        for statement in hand_to_definer(signature, []):
            op.execute(statement)
    for statement in TRIGGERS:
        op.execute(statement)
    op.execute(SET_SUPPORT_USER)
    for statement in hand_to_definer("core.set_support_user(uuid, boolean)", ["cs_operator"]):
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-1: the support mark, set only by cs_operator, and the rule that a support user holds no membership.
