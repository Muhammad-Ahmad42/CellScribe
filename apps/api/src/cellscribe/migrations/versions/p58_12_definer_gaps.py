import re

from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module

revision = "p58_12"
down_revision = "p58_11"
branch_labels = None
depends_on = None

MEMBERSHIPS = "core.org_memberships(uuid, text, uuid)"
FIND = "core.find_membership(uuid, uuid)"
USERS = "core.org_users_page(uuid, uuid, integer)"
INVITATIONS = "core.org_invitations_page(uuid, uuid, integer)"
MINE = "core.my_support_grants()"
OLD_UPDATE = "core.update_organisation(uuid, text, integer)"
NEW_UPDATE = "core.update_organisation(uuid, text, text, text, integer)"
DUTIES = """(SELECT coalesce(jsonb_agg(jsonb_build_object('workspace_id', d.id, 'workspace_name', d.name,
                'item_types', d.types) ORDER BY d.name, d.id), '[]'::jsonb)
           FROM (SELECT w.id, w.name, array_agg(DISTINCT x.subject_type ORDER BY x.subject_type) AS types
                   FROM (SELECT s.workspace_id, s.subject_type FROM workflow.approver_assignment s
                          WHERE s.user_id = u.id
                         UNION
                         SELECT s.workspace_id, s.subject_type FROM workflow.approver_assignment s
                           JOIN workflow.approver_group_member g
                             ON g.group_id = s.group_id AND g.workspace_id = s.workspace_id
                          WHERE g.user_id = u.id) x
                   JOIN core.workspace w ON w.id = x.workspace_id
                  WHERE w.organisation_id = p_organisation GROUP BY w.id, w.name) d),
"""
INVITATIONS_BODY = """
CREATE FUNCTION core.org_invitations_page(p_organisation uuid, p_cursor uuid, p_limit integer)
  RETURNS TABLE (id uuid, kind text, workspace_id uuid, role text, email text, state text,
                 created_at timestamptz, expires_at timestamptz, total bigint, accepted_at timestamptz,
                 revoked_at timestamptz, invited_by uuid, invited_by_name text, workspace_name text)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_at timestamptz := (SELECT c.created_at FROM core.invitation c WHERE c.id = p_cursor);
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  RETURN QUERY
  SELECT i.id, i.kind, i.workspace_id, i.role, i.email,
         CASE WHEN i.accepted_at IS NOT NULL THEN 'accepted' WHEN i.revoked_at IS NOT NULL THEN 'withdrawn'
              WHEN i.expires_at <= now() THEN 'expired' ELSE 'open' END,
         i.created_at, i.expires_at, count(*) OVER (), i.accepted_at, i.revoked_at, i.invited_by,
         s.display_name, w.name
    FROM core.invitation i
    LEFT JOIN core.app_user s ON s.id = i.invited_by
    LEFT JOIN core.workspace w ON w.id = i.workspace_id
   WHERE i.organisation_id = p_organisation
     AND (p_cursor IS NULL OR (i.created_at, i.id) < (v_at, p_cursor))
   ORDER BY i.created_at DESC, i.id DESC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$
"""
UPDATE_BODY = """
CREATE FUNCTION core.update_organisation(p_organisation uuid, p_name text, p_kind text, p_country text,
                                         p_version integer) RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_version integer;
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF (p_name IS NOT NULL AND length(btrim(p_name)) NOT BETWEEN 2 AND 120)
     OR (p_kind IS NOT NULL AND p_kind NOT IN ('operator', 'msp'))
     OR (p_country IS NOT NULL AND p_country !~ '^[A-Z]{2}$') THEN
    RAISE EXCEPTION 'organisation-invalid' USING ERRCODE = 'CS400';
  END IF;
  UPDATE core.organisation SET name = coalesce(btrim(p_name), name), kind = coalesce(p_kind, kind),
         country = coalesce(p_country, country), version = version + 1
   WHERE id = p_organisation AND version = p_version RETURNING version INTO v_version;
  IF v_version IS NOT NULL THEN
    PERFORM audit.append_org_event(p_organisation, 'organisation.updated', 'organisation:' || p_organisation,
                                   jsonb_strip_nulls(jsonb_build_object('name', btrim(p_name), 'kind', p_kind,
                                                                        'country', p_country)), NULL, NULL);
  END IF;
  RETURN v_version;
END $$
"""


def swap(body: str, old: str, new: str) -> str:
    if body.count(old) != 1:
        raise LookupError(f"expected one {old!r}")
    return body.replace(old, new)


def memberships(body: str) -> str:
    body = swap(
        body, "                 version integer)", "                 version integer, started_at timestamptz)"
    )
    return swap(body, "m.role, m.version\n", "m.role, m.version, m.created_at\n")


def find(body: str) -> str:
    body = swap(body, "ended_at timestamptz)", "ended_at timestamptz, started_at timestamptz)")
    return swap(body, "m.version, m.ended_at\n", "m.version, m.ended_at, m.created_at\n")


def users(body: str) -> str:
    body = swap(body, "approver_duties integer", "approver_duties jsonb")
    return re.sub(
        r"\(\(SELECT count\(\*\) FROM workflow\.approver_assignment.*?::integer,\n", DUTIES, body, flags=re.S
    )


def mine(body: str) -> str:
    body = swap(body, "last_used_at timestamptz)", "last_used_at timestamptz, organisation_id uuid)")
    return swap(body, "g.last_used_at\n", "g.last_used_at, w.organisation_id\n")


def replace(signature: str, body: str) -> None:
    op.execute(f"DROP FUNCTION IF EXISTS {signature}")
    op.execute(body)
    for statement in hand_to_definer(signature, ["cs_app"]):
        op.execute(statement)


def upgrade() -> None:
    op.execute(
        "ALTER TABLE core.organisation ADD CONSTRAINT organisation_country "
        "CHECK (country IS NULL OR country ~ '^[A-Z]{2}$')"
    )
    p02, p03, p07 = (earlier_module(r) for r in ("p58_02", "p58_03", "p58_07"))
    replace(MEMBERSHIPS, memberships(p02.ORG_MEMBERSHIPS))
    replace(FIND, find(p02.FIND_MEMBERSHIP))
    replace(USERS, users(p03.ORG_USERS))
    replace(INVITATIONS, INVITATIONS_BODY)
    replace(MINE, mine(p07.MINE))
    op.execute(f"DROP FUNCTION {OLD_UPDATE}")
    replace(NEW_UPDATE, UPDATE_BODY)


def downgrade() -> None:
    p02, p03, p07, p09 = (earlier_module(r) for r in ("p58_02", "p58_03", "p58_07", "p58_09"))
    op.execute(f"DROP FUNCTION {NEW_UPDATE}")
    replace(OLD_UPDATE, p09.UPDATE_ORGANISATION)
    replace(MINE, p07.MINE)
    replace(INVITATIONS, p03.ORG_INVITATIONS)
    replace(USERS, p03.ORG_USERS)
    replace(FIND, p02.FIND_MEMBERSHIP)
    replace(MEMBERSHIPS, p02.ORG_MEMBERSHIPS)
    op.execute("ALTER TABLE core.organisation DROP CONSTRAINT organisation_country")


# Batch 5.8 follow-up: definers return start dates, senders, approver duties and a settable kind and country.
