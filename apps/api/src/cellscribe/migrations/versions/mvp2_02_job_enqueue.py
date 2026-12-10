from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp2_02"
down_revision = "mvp2_01"
branch_labels = None
depends_on = None

INSERT_JOB = """
CREATE FUNCTION core.insert_job(
    p_workspace uuid, p_scope text, p_kind text, p_payload jsonb, p_dedupe_key text, p_run_after timestamptz)
  RETURNS bigint
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_key text := CASE WHEN p_dedupe_key IS NULL THEN NULL ELSE p_scope || ':' || p_dedupe_key END;
  v_id bigint;
BEGIN
  IF coalesce(p_scope, '') = '' OR coalesce(p_kind, '') = '' OR p_payload IS NULL THEN
    RAISE EXCEPTION 'job-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO core.job (workspace_id, kind, payload, dedupe_key, run_after, max_attempts)
  VALUES (p_workspace, p_kind, p_payload, v_key, coalesce(p_run_after, now()),
          CASE WHEN p_kind = 'send' THEN 3 ELSE 5 END)
  ON CONFLICT (dedupe_key) DO NOTHING
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    SELECT j.id INTO v_id FROM core.job j WHERE j.dedupe_key = v_key;
  END IF;
  RETURN v_id;
END $$
"""
ENQUEUE_JOB = """
CREATE FUNCTION core.enqueue_job(p_kind text, p_payload jsonb, p_dedupe_key text, p_run_after timestamptz)
  RETURNS bigint
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT core.insert_job(core.current_workspace(), core.current_workspace()::text,
                             p_kind, p_payload, p_dedupe_key, p_run_after) $$
"""
ENQUEUE_PLATFORM_JOB = """
CREATE FUNCTION core.enqueue_platform_job(
    p_kind text, p_payload jsonb, p_dedupe_key text, p_run_after timestamptz)
  RETURNS bigint
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT core.insert_job(NULL, 'platform', p_kind, p_payload, p_dedupe_key, p_run_after) $$
"""
FUNCTIONS = {
    "core.insert_job(uuid, text, text, jsonb, text, timestamptz)": (INSERT_JOB, []),
    "core.enqueue_job(text, jsonb, text, timestamptz)": (ENQUEUE_JOB, ["cs_app"]),
    "core.enqueue_platform_job(text, jsonb, text, timestamptz)": (ENQUEUE_PLATFORM_JOB, ["cs_scheduler"]),
}


def upgrade() -> None:
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# MVP-2: enqueue a job for the current workspace or the platform; the dedupe key carries the scope.
