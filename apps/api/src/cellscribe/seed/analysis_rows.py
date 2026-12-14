import json
from collections import Counter
from collections.abc import Sequence

import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis.catalogue.start_rows import CAUSES, SIGNATURES
from cellscribe.seed.analysis_records import Run, RunStep
from cellscribe.seed.clock import Shift
from cellscribe.seed.records import SeedData

Connection = psycopg.Connection[tuple[object, ...]]
ANALYSIS_COUNTED = ("cause_types", "fault_signatures", "runs", "run_steps", "run_loads")
MODEL_VERSIONS = {"rules": "rules-seed"}
CAUSE = sql.SQL(
    "INSERT INTO analysis.cause_type (id, workspace_id, code, family, name, position) "
    "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (workspace_id, code) DO NOTHING"
)
SIGNATURE = sql.SQL(
    "INSERT INTO analysis.fault_signature (id, workspace_id, family, code, name, rule) "
    "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (workspace_id, code) DO NOTHING"
)
RUN = sql.SQL(
    "INSERT INTO analysis.run (id, workspace_id, kind, scope_kind, day, scope, model_versions, state, "
    "failed_step, health_score, superseded_by, started_at, finished_at, cell_count, job_id) "
    "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
STEP = sql.SQL(
    "INSERT INTO analysis.run_step (workspace_id, run_id, key, state, started_at, finished_at, figure, "
    "warnings, failure, done_by_load) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)
RUN_LOAD = sql.SQL(
    "INSERT INTO analysis.run_load (workspace_id, run_id, load_id) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING"
)


def run_values(each: Run, shift: Shift) -> tuple[object, ...]:
    ended = None if each.finished_at is None else shift.at(each.finished_at)
    kinds = (each.id, each.workspace, each.kind, each.scope_kind, shift.on(each.day))
    states = (each.state, each.failed_step, each.health_score, each.superseded_by)
    tail = (shift.at(each.started_at), ended, each.cell_count, each.job_id)
    return (*kinds, Jsonb(each.scope.model_dump(mode="json")), Jsonb(MODEL_VERSIONS), *states, *tail)


def step_values(each: RunStep, shift: Shift) -> tuple[object, ...]:
    began = None if each.started_at is None else shift.at(each.started_at)
    ended = None if each.finished_at is None else shift.at(each.finished_at)
    figure = None if each.figure is None else Jsonb(each.figure)
    failure = None if each.failure is None else Jsonb(each.failure)
    head = (each.workspace, each.run, each.key, each.state, began, ended, figure)
    return (*head, Jsonb(each.warnings), failure, each.done_by_load)


def put_all(
    connection: Connection,
    counts: Counter[str],
    name: str,
    statement: sql.SQL,
    rows: Sequence[Sequence[object]],
) -> None:
    for values in rows:
        counts[name] += max(connection.execute(statement, values).rowcount, 0)


def write_catalogue(connection: Connection, data: SeedData, counts: Counter[str]) -> None:
    for space in data.workspaces:
        causes = [(uuid7(), space.id, c.code, c.family, c.name, c.position) for c in CAUSES]
        put_all(connection, counts, "cause_types", CAUSE, causes)
        signatures = [(uuid7(), space.id, s.family, s.code, s.name, json.dumps(s.rule)) for s in SIGNATURES]
        put_all(connection, counts, "fault_signatures", SIGNATURE, signatures)


def write_analysis(connection: Connection, data: SeedData, shift: Shift, counts: Counter[str]) -> None:
    write_catalogue(connection, data, counts)
    put_all(connection, counts, "runs", RUN, [run_values(each, shift) for each in data.runs])
    put_all(connection, counts, "run_steps", STEP, [step_values(each, shift) for each in data.run_steps])
    loads = [(each.workspace, each.run, each.load) for each in data.run_loads]
    put_all(connection, counts, "run_loads", RUN_LOAD, loads)


# The 5.3 inserts of the seed: the starting catalogue for every workspace, then runs, steps and run loads.
