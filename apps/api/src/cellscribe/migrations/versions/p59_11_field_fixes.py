from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_11"
down_revision = "p59_10"
branch_labels = None
depends_on = None

POINT = """
CREATE TABLE field.point (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  visit_id     uuid NOT NULL,
  session_id   uuid,
  point_id     uuid NOT NULL,
  kind         text NOT NULL CONSTRAINT point_kind CHECK (kind IN ('planned', 'marked')),
  number       integer NOT NULL CONSTRAINT point_number CHECK (number >= 1),
  label        text NOT NULL CONSTRAINT point_label CHECK (length(label) > 0),
  lat          double precision CONSTRAINT point_lat CHECK (lat BETWEEN -90 AND 90),
  lon          double precision CONSTRAINT point_lon CHECK (lon BETWEEN -180 AND 180),
  radius_m     real CONSTRAINT point_radius CHECK (radius_m > 0),
  taken_at     timestamptz,
  accuracy_m   real CONSTRAINT point_accuracy CHECK (accuracy_m >= 0),
  distance_m   real CONSTRAINT point_distance CHECK (distance_m >= 0),
  CONSTRAINT point_marked_in_session CHECK (kind = 'planned' OR session_id IS NOT NULL),
  CONSTRAINT point_visit FOREIGN KEY (workspace_id, visit_id) REFERENCES field.visit (workspace_id, id),
  CONSTRAINT point_session FOREIGN KEY (workspace_id, session_id) REFERENCES field.session (workspace_id, id)
)
"""
VISIT = """
ALTER TABLE field.visit
  ADD COLUMN due_at timestamptz,
  ADD COLUMN kind text NOT NULL DEFAULT 'site' CONSTRAINT visit_kind
       CHECK (kind IN ('issue', 'complaint', 'change', 'site')),
  ADD COLUMN reason text CONSTRAINT visit_reason CHECK (length(reason) BETWEEN 1 AND 120),
  ADD COLUMN test_plan_id uuid,
  ADD COLUMN tests text[] NOT NULL DEFAULT '{}'
       CONSTRAINT visit_tests CHECK (tests <@ ARRAY['download', 'upload', 'latency', 'web']),
  ADD COLUMN where_kind text NOT NULL DEFAULT 'points' CONSTRAINT visit_where
       CHECK (where_kind IN ('points', 'route')),
  ADD COLUMN route jsonb,
  ADD COLUMN version integer NOT NULL DEFAULT 1,
  ADD CONSTRAINT visit_test_plan FOREIGN KEY (workspace_id, test_plan_id)
       REFERENCES field.test_plan (workspace_id, id)
"""
SESSION = """
ALTER TABLE field.session
  ADD COLUMN expected_samples integer NOT NULL DEFAULT 0 CONSTRAINT session_expected_samples
       CHECK (expected_samples BETWEEN 0 AND 2000000),
  ADD COLUMN expected_results integer NOT NULL DEFAULT 0 CONSTRAINT session_expected_results
       CHECK (expected_results BETWEEN 0 AND 100000),
  ADD COLUMN upload_state text NOT NULL DEFAULT 'receiving' CONSTRAINT session_upload
       CHECK (upload_state IN ('receiving', 'complete')),
  ADD COLUMN phone_model text,
  ADD COLUMN os_version text,
  ADD COLUMN app_version text,
  ADD COLUMN server_name text,
  ADD COLUMN battery_start_pct smallint
       CONSTRAINT session_battery_start CHECK (battery_start_pct BETWEEN 0 AND 100),
  ADD COLUMN battery_end_pct smallint
       CONSTRAINT session_battery_end CHECK (battery_end_pct BETWEEN 0 AND 100),
  ADD COLUMN nr_reporting text NOT NULL DEFAULT 'full' CONSTRAINT session_nr
       CHECK (nr_reporting IN ('full', 'anchor_only')),
  ADD COLUMN phase text CONSTRAINT session_phase CHECK (phase IN ('before', 'after'))
"""
SAMPLE = """
ALTER TABLE field.sample
  ADD COLUMN point_id uuid,
  ADD COLUMN accuracy_m real CONSTRAINT sample_accuracy CHECK (accuracy_m >= 0),
  ADD COLUMN speed_mps real CONSTRAINT sample_speed CHECK (speed_mps >= 0),
  ADD COLUMN mode text CONSTRAINT sample_mode CHECK (mode IN ('sa', 'nsa', 'lte', 'unknown')),
  ADD COLUMN cell_identity text,
  ADD COLUMN band text,
  ADD COLUMN arfcn integer CONSTRAINT sample_arfcn CHECK (arfcn >= 0),
  ADD COLUMN tac integer CONSTRAINT sample_tac CHECK (tac >= 0),
  ADD COLUMN csi_rsrp real,
  ADD COLUMN csi_rsrq real,
  ADD COLUMN csi_sinr real,
  ADD COLUMN cqi smallint CONSTRAINT sample_cqi CHECK (cqi BETWEEN 0 AND 15),
  ADD COLUMN timing_advance integer CONSTRAINT sample_ta CHECK (timing_advance >= 0),
  ADD COLUMN neighbours jsonb NOT NULL DEFAULT '[]',
  ADD CONSTRAINT sample_pci CHECK (pci BETWEEN 0 AND 1007)
"""
RESULT = """
ALTER TABLE field.test_result
  DROP COLUMN download_kbps, DROP COLUMN upload_kbps, DROP COLUMN latency_ms,
  ADD COLUMN point_id uuid,
  ADD COLUMN cycle integer NOT NULL DEFAULT 1 CONSTRAINT test_result_cycle CHECK (cycle >= 1),
  ADD COLUMN ended_at timestamptz,
  ADD COLUMN value real CONSTRAINT test_result_value CHECK (value >= 0),
  ADD COLUMN unit text CONSTRAINT test_result_unit CHECK (unit IN ('Mbps', 'ms', 's')),
  ADD COLUMN jitter_ms real CONSTRAINT test_result_jitter CHECK (jitter_ms >= 0),
  ADD COLUMN state text NOT NULL DEFAULT 'done' CONSTRAINT test_result_state
       CHECK (state IN ('done', 'stopped')),
  ADD COLUMN stop_reason text CONSTRAINT test_result_reason CHECK (stop_reason IN
       ('signal_lost', 'no_connection', 'server_unreachable', 'stopped_by_you', 'timed_out')),
  ADD COLUMN server_id text,
  ADD COLUMN lat double precision CONSTRAINT test_result_lat CHECK (lat BETWEEN -90 AND 90),
  ADD COLUMN lon double precision CONSTRAINT test_result_lon CHECK (lon BETWEEN -180 AND 180),
  ADD COLUMN replaced_by uuid,
  ADD CONSTRAINT test_result_stopped CHECK (state = 'done' OR (value IS NULL AND stop_reason IS NOT NULL))
"""
UPGRADE = [
    "ALTER TABLE field.visit DROP CONSTRAINT visit_state",
    "ALTER TABLE field.visit ALTER COLUMN state SET DEFAULT 'not_assigned'",
    "ALTER TABLE field.visit ADD CONSTRAINT visit_state "
    "CHECK (state IN ('not_assigned', 'assigned', 'in_progress', 'done'))",
    VISIT,
    SESSION,
    SAMPLE,
    "CREATE INDEX sample_point ON field.sample (workspace_id, point_id)",
    "ALTER TABLE field.test_result DROP CONSTRAINT test_result_kind",
    "ALTER TABLE field.test_result ADD CONSTRAINT test_result_kind "
    "CHECK (kind IN ('download', 'upload', 'latency', 'web'))",
    RESULT,
    "CREATE INDEX test_result_point ON field.test_result (workspace_id, point_id)",
    POINT,
    "CREATE UNIQUE INDEX point_once ON field.point (workspace_id, visit_id, point_id, "
    "coalesce(session_id, '00000000-0000-0000-0000-000000000000'::uuid))",
    "CREATE INDEX point_session ON field.point (workspace_id, session_id)",
    *secure_tenant_table("field.point"),
]
RESULT_COLUMNS = (
    "replaced_by lon lat server_id stop_reason state jitter_ms unit value ended_at cycle point_id"
)
SAMPLE_COLUMNS = (
    "neighbours timing_advance cqi csi_sinr csi_rsrq csi_rsrp tac arfcn band cell_identity mode "
    "speed_mps accuracy_m point_id"
)
SESSION_COLUMNS = (
    "phase nr_reporting battery_end_pct battery_start_pct server_name app_version os_version "
    "phone_model upload_state expected_results expected_samples"
)
VISIT_COLUMNS = "version route where_kind tests test_plan_id reason kind due_at"


def drop_columns(table: str, names: str) -> str:
    return f"ALTER TABLE {table} " + ", ".join(f"DROP COLUMN {name}" for name in names.split())


DOWNGRADE = [
    "DROP TABLE field.point",
    "DROP INDEX field.test_result_point",
    drop_columns("field.test_result", RESULT_COLUMNS),
    "ALTER TABLE field.test_result ADD COLUMN download_kbps real, ADD COLUMN upload_kbps real, "
    "ADD COLUMN latency_ms real",
    "ALTER TABLE field.test_result DROP CONSTRAINT test_result_kind",
    "UPDATE field.test_result SET kind = CASE WHEN kind IN ('latency', 'web') THEN kind ELSE 'speed' END",
    "ALTER TABLE field.test_result ADD CONSTRAINT test_result_kind "
    "CHECK (kind IN ('speed', 'latency', 'web'))",
    "DROP INDEX field.sample_point",
    "ALTER TABLE field.sample DROP CONSTRAINT sample_pci",
    drop_columns("field.sample", SAMPLE_COLUMNS),
    drop_columns("field.session", SESSION_COLUMNS),
    "ALTER TABLE field.visit DROP CONSTRAINT visit_test_plan",
    drop_columns("field.visit", VISIT_COLUMNS),
    "ALTER TABLE field.visit DROP CONSTRAINT visit_state",
    "UPDATE field.visit SET state = 'assigned' WHERE state = 'not_assigned'",
    "ALTER TABLE field.visit ALTER COLUMN state SET DEFAULT 'assigned'",
    "ALTER TABLE field.visit ADD CONSTRAINT visit_state "
    "CHECK (state IN ('assigned', 'in_progress', 'done', 'cancelled'))",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 fix: field visits, sessions, samples and results as the contract has them, and field.point.
