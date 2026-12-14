from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB

SAMPLE_INSERT = text(
    "INSERT INTO field.sample (id, workspace_id, session_id, taken_at, lat, lon, tech, pci, rsrp, rsrq, "
    "sinr, point_id, accuracy_m, speed_mps, mode, cell_identity, band, arfcn, tac, csi_rsrp, csi_rsrq, "
    "csi_sinr, cqi, timing_advance, neighbours) "
    "SELECT x.id, core.current_workspace(), :session, x.taken_at, x.lat, x.lon, x.tech, x.pci, x.rsrp, "
    "x.rsrq, x.sinr, x.point_id, x.accuracy_m, x.speed_mps, x.mode, x.cell_identity, x.band, x.arfcn, "
    "x.tac, x.csi_rsrp, x.csi_rsrq, x.csi_sinr, x.cqi, x.timing_advance, x.neighbours "
    "FROM jsonb_to_recordset(:rows) AS x(id uuid, taken_at timestamptz, lat float8, lon float8, "
    "tech text, pci int, rsrp real, rsrq real, sinr real, point_id uuid, accuracy_m real, "
    "speed_mps real, mode text, cell_identity text, band text, arfcn int, tac int, csi_rsrp real, "
    "csi_rsrq real, csi_sinr real, cqi smallint, timing_advance int, neighbours jsonb) "
    "ON CONFLICT (id) DO NOTHING RETURNING id"
).bindparams(bindparam("rows", type_=JSONB()))
RESULT_INSERT = text(
    "INSERT INTO field.test_result (id, workspace_id, session_id, kind, started_at, point_id, cycle, "
    "ended_at, value, unit, jitter_ms, state, stop_reason, server_id, lat, lon, replaced_by) "
    "SELECT x.id, core.current_workspace(), :session, x.test, x.started_at, x.point_id, x.cycle, "
    "x.ended_at, x.value, x.unit, x.jitter_ms, x.state, x.stop_reason, x.server_id, x.lat, x.lon, "
    "x.replaced_by FROM jsonb_to_recordset(:rows) AS x(id uuid, test text, started_at timestamptz, "
    "point_id uuid, cycle int, ended_at timestamptz, value real, unit text, jitter_ms real, "
    "state text, stop_reason text, server_id text, lat float8, lon float8, replaced_by uuid) "
    "ON CONFLICT (id) DO NOTHING RETURNING id"
).bindparams(bindparam("rows", type_=JSONB()))


# The two idempotent batch inserts: one statement each, a repeated ID is skipped and not returned.
