from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p44_03"
down_revision = "p44_02"
branch_labels = None
depends_on = None

BATCH = 10000
TEMPLATE = """
CREATE FUNCTION {name}() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_rows integer;
BEGIN
  WITH gone AS (
    {change} WHERE ctid IN (SELECT t.ctid FROM {table} t WHERE {due} LIMIT {batch})
    RETURNING 1)
  SELECT count(*)::integer INTO v_rows FROM gone;
  IF v_rows > 0 THEN
    PERFORM audit.append_platform_event('{action}', '{table}', jsonb_build_object('rows', v_rows));
  END IF;
  RETURN v_rows;
END $$
"""
DELETE = "DELETE FROM {table}"
RULES = {
    "core.prune_jobs": ("core.job", "coalesce(t.done_at, t.failed_at) < now() - interval '30 days'", DELETE),
    "core.prune_idempotency": ("core.idempotency", "t.created_at < now() - interval '24 hours'", DELETE),
    "core.prune_rate_limits": ("core.rate_limit", "t.window_start < now() - interval '1 day'", DELETE),
    "delivery.prune_notifications": (
        "delivery.notification",
        "t.created_at < now() - interval '30 days'",
        DELETE,
    ),
    "intake.purge_rejects": ("intake.reject", "t.created_at < now() - interval '90 days'", DELETE),
    "core.purge_model_call_text": (
        "ai.model_call",
        "t.text_removed_at IS NULL AND t.created_at < now() - interval '90 days'",
        "UPDATE ai.model_call SET prompt_text = NULL, output_text = NULL, text_removed_at = now()",
    ),
}
GRANTS = [
    "GRANT USAGE ON SCHEMA intake TO cs_scheduler",
    "GRANT DELETE ON core.job TO cs_definer",
    "GRANT SELECT, DELETE ON core.idempotency, core.rate_limit, delivery.notification, intake.reject "
    "TO cs_definer",
    "GRANT SELECT, UPDATE (prompt_text, output_text, text_removed_at) ON ai.model_call TO cs_definer",
]
UNDO_GRANTS = [
    "REVOKE SELECT, UPDATE (prompt_text, output_text, text_removed_at) ON ai.model_call FROM cs_definer",
    "REVOKE SELECT ON ai.model_call FROM cs_definer",
    "REVOKE SELECT, DELETE ON core.idempotency, core.rate_limit, delivery.notification, intake.reject "
    "FROM cs_definer",
    "REVOKE DELETE ON core.job FROM cs_definer",
    "REVOKE USAGE ON SCHEMA intake FROM cs_scheduler",
]


def body(name: str) -> str:
    table, due, change = RULES[name]
    action = "retention.purged" if ".purge_" in name else "retention.pruned"
    return TEMPLATE.format(
        name=name, table=table, due=due, change=change.format(table=table), batch=BATCH, action=action
    )


def upgrade() -> None:
    for statement in GRANTS:
        op.execute(statement)
    for name in RULES:
        op.execute(body(name))
        for statement in hand_to_definer(f"{name}()", ["cs_scheduler"]):
            op.execute(statement)


def downgrade() -> None:
    for name in reversed(list(RULES)):
        op.execute(f"DROP FUNCTION {name}()")
    for statement in UNDO_GRANTS:
        op.execute(statement)


# Batch 4.4: platform prunes and the 90-day purges (B99), each a batch of rows and one platform event.
