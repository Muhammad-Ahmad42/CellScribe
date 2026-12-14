from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p52_08"
down_revision = "p52_07"
branch_labels = None
depends_on = None

DUE_REPORT_CHECKS = """
CREATE FUNCTION intake.due_report_checks() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_source record;
  v_day date;
  v_zone text;
  v_due timestamptz;
  v_key text;
  v_made integer := 0;
BEGIN
  FOR v_source IN
    SELECT s.id, s.workspace_id, s.usual_arrival, s.created_at, w.time_zone
      FROM intake.source s JOIN core.workspace w ON w.id = s.workspace_id
     WHERE s.usual_arrival IS NOT NULL AND s.paused_at IS NULL
  LOOP
    BEGIN
      FOR v_day IN SELECT ((now() AT TIME ZONE 'UTC')::date + g) FROM generate_series(-3, 1) g LOOP
        v_zone := coalesce((SELECT z.time_zone FROM core.workspace_zone z
                             WHERE z.workspace_id = v_source.workspace_id AND z.effective_on <= v_day
                             ORDER BY z.effective_on DESC LIMIT 1), v_source.time_zone, 'UTC');
        v_due := (v_day + v_source.usual_arrival + interval '30 minutes') AT TIME ZONE v_zone;
        CONTINUE WHEN v_due > now() OR v_due <= now() - interval '1 day'
                      OR v_day < (v_source.created_at AT TIME ZONE v_zone)::date;
        v_key := 'expected_report_check:' || v_source.id || ':' || to_char(v_day, 'YYYY-MM-DD');
        CONTINUE WHEN EXISTS (SELECT 1 FROM core.job j
                               WHERE j.dedupe_key = v_source.workspace_id::text || ':' || v_key);
        PERFORM core.insert_job(v_source.workspace_id, v_source.workspace_id::text, 'expected_report_check',
                                jsonb_build_object('source_id', v_source.id,
                                                   'day', to_char(v_day, 'YYYY-MM-DD')),
                                v_key, now());
        v_made := v_made + 1;
      END LOOP;
    EXCEPTION WHEN invalid_parameter_value THEN
      CONTINUE;
    END;
  END LOOP;
  RETURN v_made;
END $$
"""
STALLED_FILES = """
CREATE FUNCTION intake.stalled_files() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_file record;
  v_made integer := 0;
BEGIN
  FOR v_file IN
    SELECT f.id, f.workspace_id, f.job_id
      FROM intake.file f JOIN core.job j ON j.id = f.job_id
     WHERE f.state IN ('received', 'checking', 'loading') AND j.failed_at IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM core.job k WHERE k.dedupe_key = f.workspace_id::text
                       || ':file_settle:' || f.id || ':' || f.job_id)
     ORDER BY j.failed_at, f.id LIMIT 1000
  LOOP
    PERFORM core.insert_job(v_file.workspace_id, v_file.workspace_id::text, 'file_settle',
                            jsonb_build_object('file_id', v_file.id, 'job_id', v_file.job_id),
                            'file_settle:' || v_file.id || ':' || v_file.job_id, now());
    v_made := v_made + 1;
  END LOOP;
  RETURN v_made;
END $$
"""
FUNCTIONS = {"intake.due_report_checks()": DUE_REPORT_CHECKS, "intake.stalled_files()": STALLED_FILES}
GRANTS = ["GRANT SELECT ON intake.source, intake.file, core.workspace_zone TO cs_definer"]
UNDO_GRANTS = ["REVOKE SELECT ON intake.source, intake.file, core.workspace_zone FROM cs_definer"]


def upgrade() -> None:
    for statement in GRANTS:
        op.execute(statement)
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_scheduler"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    for statement in UNDO_GRANTS:
        op.execute(statement)


# Batch 5.2: scheduler-only definers that enqueue the late-report checks and settle stalled files.
