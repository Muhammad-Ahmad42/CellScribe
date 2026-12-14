from collections import Counter
from collections.abc import Sequence

import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

from cellscribe.seed.clock import Shift
from cellscribe.seed.load_records import ColumnMap, Health, Load, Upload
from cellscribe.seed.records import SeedData

Connection = psycopg.Connection[tuple[object, ...]]
LOAD_COUNTED = ("kpis", "groups", "sources", "column_maps", "files", "loads", "source_health")
KPI = sql.SQL(
    "INSERT INTO kpi.definition (workspace_id, slot, code, name, unit, better, agg, weight_slot, alarm_at) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
GROUP = sql.SQL(
    "INSERT INTO net.cell_group (id, workspace_id, kind, name) VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
SOURCE = sql.SQL(
    "INSERT INTO intake.source (id, workspace_id, kind, name, created_at) "
    "VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
COLUMN_MAP = sql.SQL(
    "INSERT INTO kpi.column_map (id, workspace_id, source_id, version, vendor_pack, columns, saved_at) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
FILE = sql.SQL(
    "INSERT INTO intake.file (id, workspace_id, source_id, name, media_type, size_bytes, sha256, state, "
    "failure_code, failure_trace, job_id, received_at) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
LOAD = sql.SQL(
    "INSERT INTO intake.load (id, workspace_id, file_id, source_id, column_map_id, state, failure_code, "
    "first_day, last_day, rows_read, rows_loaded, rows_rejected, cells_expected, cells_reported, "
    "health_score, slots, slash_zero, nil, started_at, finished_at) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) "
    "ON CONFLICT DO NOTHING"
)
HEALTH = sql.SQL(
    "INSERT INTO intake.source_health (workspace_id, source_id, day, score, parts, computed_at) "
    "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)


def column_map_values(each: ColumnMap, shift: Shift) -> tuple[object, ...]:
    columns = Jsonb([{"header": c.header, "kind": c.kind, "slot": c.slot} for c in each.columns])
    placed = (each.id, each.workspace, each.source, each.version, each.vendor_pack, columns)
    return (*placed, shift.at(each.saved_at))


def file_values(each: Upload, shift: Shift) -> tuple[object, ...]:
    return (
        each.id,
        each.workspace,
        each.source,
        each.name,
        each.media_type,
        each.size_bytes,
        bytes.fromhex(each.sha256),
        each.state,
        each.failure_code,
        each.failure_trace,
        each.job_id,
        shift.at(each.received_at),
    )


def load_values(each: Load, shift: Shift) -> tuple[object, ...]:
    days = (
        None if each.first_day is None else shift.on(each.first_day),
        None if each.last_day is None else shift.on(each.last_day),
    )
    counts = (each.rows_read, each.rows_loaded, each.rows_rejected, each.cells_expected, each.cells_reported)
    ended = None if each.finished_at is None else shift.at(each.finished_at)
    ids = (each.id, each.workspace, each.file, each.source, each.column_map, each.state, each.failure_code)
    tail = (each.health_score, each.slots, each.slash_zero, each.nil, shift.at(each.started_at), ended)
    return (*ids, *days, *counts, *tail)


def health_values(each: Health, shift: Shift) -> tuple[object, ...]:
    parts = Jsonb({"expected": each.expected, "reported": each.reported, "usable": each.usable})
    return (each.workspace, each.source, shift.on(each.day), each.score, parts, shift.at(each.computed_at))


def put_all(
    connection: Connection,
    counts: Counter[str],
    name: str,
    statement: sql.SQL,
    rows: Sequence[Sequence[object]],
) -> None:
    for values in rows:
        counts[name] += max(connection.execute(statement, values).rowcount, 0)


def write_loads(connection: Connection, data: SeedData, shift: Shift, counts: Counter[str]) -> None:
    put_all(
        connection,
        counts,
        "kpis",
        KPI,
        [
            (k.workspace, k.slot, k.code, k.name, k.unit, k.better, k.agg, k.weight_slot, k.alarm_at)
            for k in data.kpis
        ],
    )
    put_all(connection, counts, "groups", GROUP, [(g.id, g.workspace, g.kind, g.name) for g in data.groups])
    put_all(
        connection,
        counts,
        "sources",
        SOURCE,
        [(s.id, s.workspace, s.kind, s.name, shift.at(s.created_at)) for s in data.sources],
    )
    put_all(
        connection, counts, "column_maps", COLUMN_MAP, [column_map_values(m, shift) for m in data.column_maps]
    )
    put_all(connection, counts, "files", FILE, [file_values(f, shift) for f in data.files])
    put_all(connection, counts, "loads", LOAD, [load_values(each, shift) for each in data.loads])
    put_all(
        connection, counts, "source_health", HEALTH, [health_values(h, shift) for h in data.source_health]
    )


# The 5.2 inserts of the seed: KPIs, groups, upload source, map, files, loads and health, each idempotent.
