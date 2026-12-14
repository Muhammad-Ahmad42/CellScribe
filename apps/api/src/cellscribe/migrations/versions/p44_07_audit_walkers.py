from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module
from cellscribe.core.db.rls import force_row_security

revision = "p44_07"
down_revision = "p44_06"
branch_labels = None
depends_on = None

VERIFIED_POSITION = """
CREATE TABLE audit.verified_position (
  kind        text NOT NULL CONSTRAINT verified_position_kind
              CHECK (kind IN ('event', 'org_event', 'platform_event')),
  scope       text NOT NULL,
  seq         bigint NOT NULL CONSTRAINT verified_position_seq CHECK (seq >= 0),
  hash        bytea NOT NULL,
  verified_at timestamptz NOT NULL,
  PRIMARY KEY (kind, scope)
)
"""
WALKERS = {
    "audit.walk_event_chain(uuid, bigint, bytea)": {
        "name": "walk_event_chain",
        "arguments": "p_workspace uuid, ",
        "guard": "p_workspace IS NOT NULL",
        "refusal": "workspace-required",
        "code": "CS400",
        "scope": "e.workspace_id::text",
        "ref": "NULL::text",
        "table": "event",
        "scope_filter": "e.workspace_id = p_workspace",
        "head_scope": "p_workspace::text",
    },
    "audit.walk_org_chain(uuid, bigint, bytea)": {
        "name": "walk_org_chain",
        "arguments": "p_organisation uuid, ",
        "guard": "p_organisation IS NOT NULL",
        "refusal": "organisation-required",
        "code": "CS400",
        "scope": "e.organisation_id::text",
        "ref": "nullif(concat_ws('#', e.ref_workspace_id::text, e.ref_seq::text), '')",
        "table": "org_event",
        "scope_filter": "e.organisation_id = p_organisation",
        "head_scope": "p_organisation::text",
    },
}
CHAIN_HEADS = """
CREATE FUNCTION audit.chain_heads()
  RETURNS TABLE (kind text, scope text, seq bigint, hash bytea, at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT h.kind, h.scope, h.seq, h.hash, h.at FROM audit.chain_head h ORDER BY h.kind, h.scope $$
"""
ORGANISATION_IDS = """
CREATE FUNCTION core.organisation_ids_for_platform() RETURNS SETOF uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT o.id FROM core.organisation o ORDER BY o.id $$
"""
PLATFORM = {
    "audit.chain_heads()": CHAIN_HEADS,
    "core.organisation_ids_for_platform()": ORGANISATION_IDS,
}
TABLE_STATEMENTS = [
    VERIFIED_POSITION,
    *force_row_security("audit.verified_position"),
    "REVOKE DELETE, TRUNCATE ON audit.verified_position FROM cs_owner",
    "GRANT SELECT, INSERT, UPDATE ON audit.verified_position TO cs_definer",
]


def upgrade() -> None:
    for statement in TABLE_STATEMENTS:
        op.execute(statement)
    template = earlier_module("p3_15").TEMPLATE
    for signature, values in WALKERS.items():
        op.execute(template.format(**values))
        for statement in hand_to_definer(signature, []):
            op.execute(statement)
    for signature, body in PLATFORM.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_scheduler"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in [*reversed(list(PLATFORM)), *reversed(list(WALKERS))]:
        op.execute(f"DROP FUNCTION {signature}")
    op.execute("DROP TABLE audit.verified_position")


# Batch 4.4 (B104): the last verified position per chain, chain walkers by scope, heads and organisations.
