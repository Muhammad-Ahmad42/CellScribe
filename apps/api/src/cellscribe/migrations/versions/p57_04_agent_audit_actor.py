from alembic import op

from cellscribe.core.db.history import earlier_function, edited_function

revision = "p57_04"
down_revision = "p57_03"
branch_labels = None
depends_on = None

AGENT_ACTOR = "p_actor !~ '^agent:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'"
AGENT_RUN = (
    "NOT (p_kind = 'event' AND core.current_user_id() IS NULL AND p_actor ~ "
    "'^agent:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' "
    "AND EXISTS (SELECT 1 FROM agent.agent_run r WHERE r.id = substr(p_actor, 7)::uuid "
    "AND r.workspace_id = (p_row ->> 'workspace_id')::uuid))"
)
OLD_ACTOR = "ELSE coalesce(core.current_user_id()::text, 'system') END"
NEW_ACTOR = (
    "WHEN pg_has_role(session_user, 'cs_scheduler', 'MEMBER')\n"
    "         OR pg_has_role(session_user, 'cs_operator', 'MEMBER')\n"
    "         THEN 'system'\n         ELSE coalesce(core.current_user_id()::text, 'system') END"
)


def upgrade() -> None:
    op.execute("GRANT SELECT (id, workspace_id) ON agent.agent_run TO cs_definer")
    op.execute(edited_function("p44_06", "CHECK_LINK", AGENT_ACTOR, AGENT_RUN))
    op.execute(edited_function("p44_06", "SESSION_ACTOR", OLD_ACTOR, NEW_ACTOR))


def downgrade() -> None:
    op.execute(earlier_function("p44_06", "SESSION_ACTOR"))
    op.execute(earlier_function("p44_06", "CHECK_LINK"))
    op.execute("REVOKE SELECT (id, workspace_id) ON agent.agent_run FROM cs_definer")


# Batch 5.7 (B106, B122): agent actors only on the workspace chain for a real run; no user for jobs.
